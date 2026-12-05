import { createHmac, randomBytes } from "crypto";
import { readList, saveListItem } from "@/lib/db";
import { useDb, db, tx } from "@/lib/pg";
import { REFRESH_SECONDS } from "@/lib/auth";

// Refresh tokens: random 256-bit values kept in an HttpOnly cookie. The database (table refresh_tokens, or
// data/refreshTokens.json in the local dev mode) stores only an HMAC of the token, keyed with REFRESH_TOKEN_SECRET, so
// a leaked table cannot be used to sign in. Every refresh rotates the token (the old one is marked rotated).
//   - A rotated token used again within GRACE_MS is accepted (two tabs refreshing together).
//   - A rotated token used again after that means it was copied: every token of that user is revoked.
//   - A revoked token (logout, password change, deactivated user) is simply refused.

const GRACE_MS = 30 * 1000;

let warned = false;
function secret() {
  const value = process.env.REFRESH_TOKEN_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("Set REFRESH_TOKEN_SECRET (a long random string) in the environment.");
  if (!warned) { warned = true; console.warn("REFRESH_TOKEN_SECRET is not set: using the built-in development secret."); }
  return "urjacon-dev-refresh-secret-change-me";
}
const hashOf = (token) => createHmac("sha256", secret()).update(String(token)).digest("hex");
const newToken = () => randomBytes(32).toString("base64url");
const clip = (value, max) => String(value ?? "").slice(0, max);

// meta: { userAgent, ip } of the request, kept so a user (or admin) can later see where a session came from.
async function insert(sql, userId, meta) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + REFRESH_SECONDS * 1000);
  await sql`insert into refresh_tokens (token_hash, user_id, expires_at, user_agent, ip)
    values (${hashOf(token)}, ${userId}, ${expiresAt}, ${clip(meta?.userAgent, 300)}, ${clip(meta?.ip, 64)})`;
  return { token, expiresAt };
}

export async function issueRefreshToken(userId, meta) {
  if (useDb) {
    const issued = await insert(db(), userId, meta);
    // Housekeeping: rows that expired more than a day ago are not needed any more.
    db()`delete from refresh_tokens where expires_at < now() - interval '1 day'`.catch(() => {});
    return issued;
  }
  const token = newToken();
  const expiresAt = new Date(Date.now() + REFRESH_SECONDS * 1000);
  await saveListItem("refreshTokens", { id: hashOf(token), userId, expiresAt: expiresAt.toISOString(), createdAt: new Date().toISOString() });
  return { token, expiresAt };
}

// Exchanges a refresh token for a new one. Returns { userId, token, expiresAt } or null (unknown, expired, revoked or stolen).
export async function rotateRefreshToken(token, meta) {
  if (!token) return null;
  const hash = hashOf(token);
  if (useDb) {
    return tx(async (sql) => {
      const [row] = await sql`select * from refresh_tokens where token_hash = ${hash} for update`;
      if (!row || new Date(row.expires_at) <= new Date()) return null;
      if (row.revoked_at) return null; // logged out, password changed or deactivated
      if (row.rotated_at && Date.now() - new Date(row.rotated_at).getTime() > GRACE_MS) {
        await sql`update refresh_tokens set revoked_at = now() where user_id = ${row.user_id} and revoked_at is null`;
        return null; // rotated long ago and used again: copied token
      }
      if (!row.rotated_at) await sql`update refresh_tokens set rotated_at = now(), last_used_at = now() where id = ${row.id}`;
      const next = await insert(sql, row.user_id, meta);
      return { userId: row.user_id, ...next };
    });
  }
  const list = (await readList("refreshTokens")) ?? [];
  const row = list.find((r) => r.id === hash);
  if (!row || new Date(row.expiresAt) <= new Date() || row.revokedAt) return null;
  if (row.rotatedAt && Date.now() - new Date(row.rotatedAt).getTime() > GRACE_MS) {
    for (const r of list.filter((x) => x.userId === row.userId && !x.revokedAt)) await saveListItem("refreshTokens", { ...r, revokedAt: new Date().toISOString() });
    return null;
  }
  if (!row.rotatedAt) await saveListItem("refreshTokens", { ...row, rotatedAt: new Date().toISOString() });
  return { userId: row.userId, ...(await issueRefreshToken(row.userId, meta)) };
}

export async function revokeRefreshToken(token) {
  if (!token) return;
  const hash = hashOf(token);
  if (useDb) {
    await db()`update refresh_tokens set revoked_at = now() where token_hash = ${hash} and revoked_at is null`;
    return;
  }
  const row = ((await readList("refreshTokens")) ?? []).find((r) => r.id === hash);
  if (row && !row.revokedAt) await saveListItem("refreshTokens", { ...row, revokedAt: new Date().toISOString() });
}

// Ends every session of a user (password changed or reset, user deactivated or deleted).
export async function revokeUserTokens(userId) {
  if (useDb) {
    await db()`update refresh_tokens set revoked_at = now() where user_id = ${userId} and revoked_at is null`;
    return;
  }
  for (const r of ((await readList("refreshTokens")) ?? []).filter((x) => x.userId === userId && !x.revokedAt)) {
    await saveListItem("refreshTokens", { ...r, revokedAt: new Date().toISOString() });
  }
}

// { userAgent, ip } of a request, for the token rows.
export const requestMeta = (request) => ({
  userAgent: request.headers.get("user-agent") ?? "",
  ip: (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || request.headers.get("x-real-ip") || "",
});
