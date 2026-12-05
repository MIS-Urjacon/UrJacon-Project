import { NextResponse } from "next/server";
import { readUsers, saveUser, hashPassword } from "@/lib/users";
import { requireAdmin } from "@/lib/session";
import { revokeUserTokens, issueRefreshToken, requestMeta } from "@/lib/refreshTokens";
import { setAuthCookies } from "@/lib/authCookies";
import { passwordProblem } from "@/lib/passwordPolicy";

// Settings > Users > Edit user > Change password. Only an admin can do it, and it needs no current password (a user who
// forgot theirs could never give it). Body: { password }. The new password is checked against lib/passwordPolicy.js,
// stored as a hash, and every session of that user ends (their refresh tokens are revoked).
// When the admin changes their OWN password, the other devices are signed out but this browser stays signed in.
export async function POST(request, { params }) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const password = String(body.password ?? "");
  const user = (await readUsers()).find((u) => u.id === id);
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });
  const problem = passwordProblem(password, "", user.username);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  user.passwordHash = hashPassword(password);
  try {
    await saveUser(user);
    await revokeUserTokens(id);
    if (id === auth.user.id) {
      const refresh = await issueRefreshToken(id, requestMeta(request));
      return setAuthCookies(NextResponse.json({ ok: true }), request, user, refresh.token);
    }
  } catch (error) {
    console.error("Change password failed", error);
    return NextResponse.json({ error: "Could not change the password. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
