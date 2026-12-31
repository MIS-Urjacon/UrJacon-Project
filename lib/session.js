import { cookies, headers } from "next/headers";
import { NextResponse } from "next/server";
import { COOKIE_NAME, readSession } from "@/lib/auth";
import { readUsers, publicUser } from "@/lib/users";
import { canWriteLeads, canImportLeads } from "@/lib/access";
import { clientIp, ipAllowed } from "@/lib/officeIp";
import { officeIpsFor } from "@/lib/officeNetworks";

// The signed-in user, re-read from the user file so deleted/deactivated users
// and role changes take effect straight away. Returns null if not signed in.
export async function getSession() {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  const s = await readSession(token);
  if (!s) return null;
  const user = (await readUsers()).find((u) => u.id === s.id);
  if (!user || !user.active) return null;
  if (user.officeOnly && !ipAllowed(clientIp(await headers()), await officeIpsFor(user))) return null;
  return publicUser(user);
}

// For admin-only route handlers. Returns { user } or { error: Response }.
export async function requireAdmin() {
  const user = await getSession();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (user.role !== "admin") {
    return { error: NextResponse.json({ error: "Admin access required" }, { status: 403 }) };
  }
  return { user };
}

// For the Excel imports of the Leads page (Lead import, BP SC Number suggestions): only users given the import permission.
export async function requireLeadImporter() {
  const user = await getSession();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canImportLeads(user)) {
    return { error: NextResponse.json({ error: "You do not have permission to import. Ask the admin." }, { status: 403 }) };
  }
  return { user };
}

// For lead write routes (create / update / quotation / convert). Returns { user } or { error }.
export async function requireLeadWriter() {
  const user = await getSession();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canWriteLeads(user)) {
    return { error: NextResponse.json({ error: "Your role cannot change leads" }, { status: 403 }) };
  }
  return { user };
}
