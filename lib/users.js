import { scryptSync, randomBytes, timingSafeEqual } from "crypto";
import { readList, saveListItem, removeListItem } from "@/lib/db";
import { useDb } from "@/lib/pg";
import { nextRecordId, sqlReadUsers, sqlSaveUser, sqlRemoveUser } from "@/lib/sql";

// Users are stored through lib/db.js. Passwords are stored as salted scrypt hashes.

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  return `${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function verifyPassword(password, stored) {
  const [salt, hash] = (stored ?? "").split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

// Every API request checks the session (users table) and many routes read the users again. In the database
// mode the list is kept for a few seconds in the process (dropped at once by a save / delete in this process),
// so a page load does not wait for the same users query several times.
const USERS_TTL_MS = 5000;
let usersCache = null; // { at, promise }
export const dropUsersCache = () => { usersCache = null; };

export async function saveUser(user) {
  dropUsersCache();
  return useDb ? sqlSaveUser(user) : saveListItem("users", user);
}

export async function createUser(user, existing) {
  const next = () => Math.max(0, ...existing.map((u) => Number(u.id.split("-")[1]) || 0)) + 1;
  user.id = useDb ? await nextRecordId("user") : `U-${String(next()).padStart(4, "0")}`;
  dropUsersCache();
  return useDb ? sqlSaveUser(user, { insert: true }) : saveUser(user);
}

export async function removeUser(id) {
  dropUsersCache();
  return useDb ? sqlRemoveUser(id) : removeListItem("users", id);
}

// Only an empty local JSON demo gets a default admin.
export async function readUsers() {
  if (useDb) {
    if (!usersCache || Date.now() - usersCache.at > USERS_TTL_MS) {
      const entry = { at: Date.now(), promise: sqlReadUsers() };
      entry.promise.catch(() => { if (usersCache === entry) usersCache = null; });
      usersCache = entry;
    }
    return structuredClone(await usersCache.promise); // callers may change what they get
  }
  const stored = await readList("users");
  if (stored?.length) return stored;
  const seed = [
    {
      id: "U-0001",
      username: "admin",
      name: "Admin",
      role: "admin",
      active: true,
      passwordHash: hashPassword("admin123"),
      createdAt: new Date().toISOString(),
    },
  ];
  await Promise.all(seed.map(saveUser));
  return seed;
}

// Never send the password hash to the browser.
export const publicUser = ({ passwordHash, ...rest }) => rest;
