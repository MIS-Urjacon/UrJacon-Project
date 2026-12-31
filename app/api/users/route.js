import { NextResponse } from "next/server";
import { readUsers, createUser, hashPassword, publicUser } from "@/lib/users";
import { requireAdmin } from "@/lib/session";
import { cleanMobile, cleanEmail, mobileProblem, emailProblem } from "@/lib/userContact";
import { ROLE_KEYS, GRANTABLE_PAGES, IMPORT_PERMISSION, defaultPages } from "@/lib/access";

const ROLES = ROLE_KEYS;

// Custom page list: an array of grantable slugs. Returns null when it equals the role's
// default (so the user keeps following the role), or false when invalid.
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

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  return NextResponse.json((await readUsers()).map(publicUser));
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const b = await request.json().catch(() => ({}));
  const username = String(b.username ?? "").trim();
  const name = String(b.name ?? "").trim();
  const password = String(b.password ?? "");
  if (!/^[a-zA-Z0-9._-]{3,30}$/.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3-30 letters, numbers, dot, dash or underscore" },
      { status: 400 }
    );
  }
  if (!name || name.length > 80) {
    return NextResponse.json({ error: "Enter the user's name" }, { status: 400 });
  }
  const mobileNumber = cleanMobile(b.mobileNumber);
  const email = cleanEmail(b.email);
  const contactError = mobileProblem(mobileNumber) || emailProblem(email);
  if (contactError) return NextResponse.json({ error: contactError }, { status: 400 });
  if (!ROLES.includes(b.role)) return NextResponse.json({ error: "Select a role" }, { status: 400 });
  if (password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }
  const pages = cleanPages(b.pages, b.role);
  if (pages === false) return NextResponse.json({ error: "Invalid page list" }, { status: 400 });
  const users = await readUsers();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    return NextResponse.json({ error: "This username already exists" }, { status: 409 });
  }
  if (email && users.some((u) => (u.email ?? "").toLowerCase() === email)) {
    return NextResponse.json({ error: "This email is already used by another user" }, { status: 409 });
  }
  const user = {
    username,
    name,
    mobileNumber,
    email,
    role: b.role,
    active: true,
    ...(pages ? { pages } : {}),
    ...(b.officeOnly && b.role !== "admin" ? { officeOnly: true } : {}),
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  try {
    await createUser(user, users);
  } catch (e) {
    if (e.code === "23505") return NextResponse.json({ error: "This username already exists" }, { status: 409 });
    // e.g. the `pages` column is missing: answer with a readable message instead of an empty 500
    return NextResponse.json({ error: e.message || "Could not save the user" }, { status: 500 });
  }
  return NextResponse.json(publicUser(user), { status: 201 });
}
