// Login tokens. Two cookies, both HttpOnly:
//   access token  (urjacon_session): signed (HMAC-SHA256), short life (ACCESS_TOKEN_TTL_MINUTES, default 15). It says who
//                  the user is for proxy.js and the route handlers. Web Crypto only, so it also works in proxy.js.
//   refresh token (urjacon_refresh): random, long life (REFRESH_TOKEN_TTL_DAYS, default 7). It can only be used at
//                  /api/auth/refresh to get a new access token (and a new refresh token). Stored hashed in the
//                  database (lib/refreshTokens.js), so logout / a password change / deactivating the user really
//                  ends the session.
// The server also re-checks the user on API calls (lib/session.js), so a deleted or deactivated user loses access
// even while the access token is still valid. Values come from the environment (.env, see .env.example).
export const COOKIE_NAME = "urjacon_session";
export const REFRESH_COOKIE_NAME = "urjacon_refresh";

const positive = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};
export const ACCESS_SECONDS = Math.round(positive(process.env.ACCESS_TOKEN_TTL_MINUTES, 15) * 60);
export const REFRESH_SECONDS = Math.round(positive(process.env.REFRESH_TOKEN_TTL_DAYS, 7) * 24 * 60 * 60);

// Cookie attributes. Over https the cookies are SameSite=None + Secure + Partitioned so the app also signs in when it is
// embedded in another site (an iframe in another system); a Lax cookie is not sent in a cross-site frame, which showed
// "Could not save the login session". Over http (local dev) they stay Lax.
export function sessionCookieOptions(request, extra = {}) {
  const secure = request.nextUrl.protocol === "https:";
  return { httpOnly: true, path: "/", secure, sameSite: secure ? "none" : "lax", ...(secure ? { partitioned: true } : {}), ...extra };
}
// The refresh cookie is only sent to the auth endpoints, never with page or data requests.
export const refreshCookieOptions = (request, extra = {}) => sessionCookieOptions(request, { path: "/api/auth", ...extra });

// Signing secret of the access token: ACCESS_TOKEN_SECRET (AUTH_SECRET is the older name and still works).
// Without one, only local development uses a built-in dummy; production refuses to sign or read tokens.
let warned = false;
function secret() {
  const value = process.env.ACCESS_TOKEN_SECRET || process.env.AUTH_SECRET;
  if (value) return value;
  if (process.env.NODE_ENV === "production") throw new Error("Set ACCESS_TOKEN_SECRET (a long random string) in the environment.");
  if (!warned) { warned = true; console.warn("ACCESS_TOKEN_SECRET is not set: using the built-in development secret."); }
  return "urjacon-dev-secret-change-me";
}

const enc = new TextEncoder();
const toB64u = (bytes) =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const fromB64u = (s) =>
  Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

function hmacKey() {
  return crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-256" }, false, [
    "sign",
    "verify",
  ]);
}

// A new access token. `exp` can be passed to keep the expiry of an existing token (used when only the role changed).
export async function createSession(user, { exp } = {}) {
  const payload = toB64u(
    enc.encode(
      JSON.stringify({
        id: user.id,
        u: user.username,
        n: user.name,
        r: user.role,
        p: Array.isArray(user.pages) ? user.pages : undefined,
        o: user.officeIps, // office networks of an "office only" user (see lib/officeIp.js)
        exp: exp ?? Date.now() + ACCESS_SECONDS * 1000,
      })
    )
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(payload)));
  return `${payload}.${toB64u(sig)}`;
}

// Returns the access token payload, or null if missing, tampered with or expired.
export async function readSession(token) {
  try {
    if (!token) return null;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(), fromB64u(sig), enc.encode(payload));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64u(payload)));
    return data.exp > Date.now() ? data : null;
  } catch {
    return null;
  }
}
