import postgres from "postgres";
import { cookies } from "next/headers";
import { COOKIE_NAME, readSession } from "@/lib/auth";

// Postgres connection for the tables of prisma/schema.prisma (server-side only).
// The runtime uses a dedicated login through the session pooler. Owner URLs are for migrations.
const URL_ = process.env.APP_DATABASE_URL;
export const useDb = Boolean(URL_ || process.env.DIRECT_URL || process.env.DATABASE_URL);

// One client per server process (kept on globalThis so a dev reload does not open new connections).
export function db() {
  if (!URL_) throw new Error("Set APP_DATABASE_URL to the urjacon_runtime connection string.");
  const { username, hostname } = new URL(URL_);
  if (decodeURIComponent(username).split(".")[0] !== "urjacon_runtime") {
    throw new Error("APP_DATABASE_URL must use the urjacon_runtime database login.");
  }
  globalThis.__urjaconRuntimeDb ??= postgres(URL_, {
    prepare: false,
    // The Supabase session pooler allows only ~15 connections for the whole project, shared by every server
    // instance (each Vercel instance, the dev server). Keep each instance small and give idle ones back quickly,
    // or a few instances use them all up and every page fails with EMAXCONNSESSION. Override with DB_POOL_MAX.
    max: Number(process.env.DB_POOL_MAX) || (process.env.VERCEL ? 3 : 5),
    idle_timeout: 10,
    connect_timeout: 15,
    ssl: ["localhost", "127.0.0.1", "[::1]"].includes(hostname) ? false : "require",
    // A transaction left open (crashed request) is ended by the server instead of holding a connection.
    connection: { idle_in_transaction_session_timeout: 60000, statement_timeout: 30000 },
    onnotice: () => {},
  });
  return globalThis.__urjaconRuntimeDb;
}

// Name of the signed-in user for audit_log.changed_by (null outside a request, e.g. in scripts).
async function actorName() {
  try {
    const token = (await cookies()).get(COOKIE_NAME)?.value;
    return (await readSession(token))?.n ?? null;
  } catch {
    return null;
  }
}

// Runs fn(sql) in one transaction; the database triggers record the user in audit_log.
export async function tx(fn) {
  const actor = await actorName();
  return db().begin(async (sql) => {
    if (actor) await sql`select set_config('app.user', ${actor}, true)`;
    return fn(sql);
  });
}

// Column types of every table (cached): { table: { column: { type, scale, nullable } } }
// The cache is renewed every minute: a long-running server must not keep the column rules of before a migration
// (a column that became nullable would otherwise still be written as "" and fail its CHECK).
let metaPromise;
let metaAt = 0;
export function columnMeta() {
  if (metaPromise && Date.now() - metaAt > 60000) metaPromise = undefined;
  if (!metaPromise) metaAt = Date.now();
  metaPromise ??= db()`
    select table_name, column_name, data_type, numeric_scale, is_nullable
    from information_schema.columns where table_schema = 'public'`.then((rows) => {
    const out = {};
    for (const r of rows) {
      (out[r.table_name] ??= {})[r.column_name] = { type: r.data_type, scale: r.numeric_scale, nullable: r.is_nullable === "YES" };
    }
    return out;
  }).catch((error) => {
    metaPromise = undefined;
    throw error;
  });
  return metaPromise;
}
