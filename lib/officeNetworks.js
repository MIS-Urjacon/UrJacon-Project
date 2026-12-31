import { isIP } from "net";
import { db, tx, useDb } from "@/lib/pg";
import { readList, saveListItem, removeListItem } from "@/lib/db";
import { normalizeIp } from "@/lib/officeIp";

// The office networks of "office only" logins (Settings > Users).
let cache = null; // { at, list }
const TTL_MS = 5000;

export async function readOfficeNetworks() {
  if (cache && Date.now() - cache.at < TTL_MS) return cache.list;
  const list = useDb
    ? (await db()`select id, ip, label from office_networks order by id`).map((r) => ({ id: r.id, ip: r.ip, label: r.label }))
    : (await readList("officeNetworks")) ?? [];
  cache = { at: Date.now(), list };
  return list;
}

// The networks a user is limited to, or undefined when not limited. Admin is never limited (so nobody can lock
// everyone out), and with no network saved the tick does nothing.
export async function officeIpsFor(user) {
  if (!user?.officeOnly || user.role === "admin") return undefined;
  const list = await readOfficeNetworks();
  return list.length ? list.map((n) => n.ip) : undefined;
}

const PRIVATE = /^(10\.|127\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1$|f[cd]|fe80)/;

// Returns { ip } or { error }.
export function cleanNetwork(value) {
  const [base, bits, extra] = String(value ?? "").trim().split("/");
  const ip = normalizeIp(base);
  const family = isIP(ip);
  if (!family || extra !== undefined) return { error: "Enter a valid IP address, for example 103.21.58.14" };
  if (bits !== undefined && (family !== 4 || !/^\d{1,2}$/.test(bits) || Number(bits) < 16 || Number(bits) > 32)) {
    return { error: "A range must be an IPv4 address with /16 to /32" };
  }
  if (process.env.NODE_ENV === "production" && PRIVATE.test(ip)) {
    return { error: "This is a local Wi-Fi address. Enter the office's public IP (use the button to add the current network)." };
  }
  return { ip: bits === undefined ? ip : `${ip}/${Number(bits)}` };
}

export async function addOfficeNetwork({ ip, label, createdBy }) {
  cache = null;
  if (useDb) {
    await tx((sql) => sql`insert into office_networks (ip, label, created_by) values (${ip}, ${label}, ${createdBy}) on conflict (ip) do update set label = excluded.label`);
  } else {
    const list = (await readList("officeNetworks")) ?? [];
    const found = list.find((n) => n.ip === ip);
    await saveListItem("officeNetworks", { id: found?.id ?? Math.max(0, ...list.map((n) => n.id)) + 1, ip, label });
  }
  cache = null;
}

export async function removeOfficeNetwork(id) {
  cache = null;
  if (useDb) await tx((sql) => sql`delete from office_networks where id = ${id}`);
  else await removeListItem("officeNetworks", id);
  cache = null;
}
