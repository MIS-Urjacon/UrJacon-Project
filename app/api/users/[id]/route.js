import { NextResponse } from "next/server";
import { readUsers, saveUser, removeUser, hashPassword, publicUser } from "@/lib/users";
import { requireAdmin } from "@/lib/session";
import { revokeUserTokens } from "@/lib/refreshTokens";
import { cleanMobile, cleanEmail, mobileProblem, emailProblem } from "@/lib/userContact";
import { ROLE_KEYS, GRANTABLE_PAGES, IMPORT_PERMISSION, defaultPages } from "@/lib/access";

const ROLES = ROLE_KEYS;

// Same rule as POST /api/users: null = follow the role, false = invalid.
function cleanPages(input, role) {
  if (input == null) return null;
  if (!Array.isArray(input)) return false;
  const requested = input.filter((p) => p !== "customer-documents"); // retired page; tolerate old saved access lists
  const canImport = requested.includes(IMPORT_PERMISSION); // extra permission: Excel import on the Leads page
  if (requested.some((p) => p !== IMPORT_PERMISSION && !GRANTABLE_PAGES.includes(p))) return false;
  const list = GRANTABLE_PAGES.filter((p) => requested.includes(p));
  const def = defaultPages(role);
  if (canImport) return [...list, IMPORT_PERMISSION]; // never equals a role default, so the list is kept
  return list.length === def.length && list.every((p) => def.includes(p)) ? null : list;
}
const bad = (error, status = 400) => NextResponse.json({ error }, { status });

// Keep at least one active admin so nobody can lock everyone out.
const activeAdmins = (users) => users.filter((u) => u.active && u.role === "admin").length;

export async function PUT(request, { params }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await params;
  const b = await request.json().catch(() => ({}));
  const users = await readUsers();
  const user = users.find((u) => u.id === id);
  if (!user) return bad("User not found", 404);

  const name = String(b.name ?? user.name).trim();
  const role = b.role ?? user.role;
  const active = b.active ?? user.active;
  if (!name || name.length > 80) return bad("Enter the user's name");
  if (!ROLES.includes(role)) return bad("Select a role");
  const mobileNumber = "mobileNumber" in b ? cleanMobile(b.mobileNumber) : user.mobileNumber ?? "";
  const email = "email" in b ? cleanEmail(b.email) : user.email ?? "";
  const contactError = mobileProblem(mobileNumber) || emailProblem(email);
  if (contactError) return bad(contactError);
  if (email && users.some((u) => u.id !== id && (u.email ?? "").toLowerCase() === email)) {
    return bad("This email is already used by another user", 409);
  }
  if (id === auth.user.id && (role !== "admin" || !active)) {
    return bad("You cannot remove your own admin access or deactivate yourself");
  }
  if (b.password) {
    if (String(b.password).length < 6) return bad("Password must be at least 6 characters");
    user.passwordHash = hashPassword(String(b.password));
  }
  Object.assign(user, { name, mobileNumber, email, role, active: Boolean(active) });
  if ("pages" in b) {
    const pages = cleanPages(b.pages, role);
    if (pages === false) return bad("Invalid page list");
    user.pages = pages;
  }
  if ("officeOnly" in b) user.officeOnly = Boolean(b.officeOnly);
  if (role === "admin") user.officeOnly = false;
  if (activeAdmins(users) < 1) return bad("At least one active admin is required");
  try {
    await saveUser(user);
  } catch (e) {
    // e.g. the `pages` column is missing: answer with a readable message instead of an empty 500
    return NextResponse.json({ error: e.message || "Could not save the user" }, { status: 500 });
  }
  // A new password by the admin, or a deactivated user: every session of that user ends (their refresh tokens stop working).
  if (b.password || !user.active) await revokeUserTokens(id).catch((error) => console.error("Could not revoke the tokens", error));
  return NextResponse.json(publicUser(user));
}

export async function DELETE(_request, { params }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await params;
  if (id === auth.user.id) return bad("You cannot delete your own account");
  const users = await readUsers();
  const rest = users.filter((u) => u.id !== id);
  if (activeAdmins(rest) < 1) return bad("At least one active admin is required");
  await revokeUserTokens(id).catch((error) => console.error("Could not revoke the tokens", error));
  await removeUser(id);
  return NextResponse.json({ ok: true });
}
