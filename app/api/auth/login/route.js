import { NextResponse } from "next/server";
import { readUsers, verifyPassword, publicUser } from "@/lib/users";
import { issueRefreshToken, requestMeta } from "@/lib/refreshTokens";
import { setAuthCookies } from "@/lib/authCookies";
import { clientIp, ipAllowed, OFFICE_ONLY_MESSAGE } from "@/lib/officeIp";
import { officeIpsFor } from "@/lib/officeNetworks";

export async function POST(request) {
  const { username, password } = await request.json().catch(() => ({}));
  let users;
  try {
    users = await readUsers();
  } catch (error) {
    // Usually the database variables of the deployment (APP_DATABASE_URL). Say so instead of an empty 500.
    console.error("Login: could not read the users", error);
    return NextResponse.json({ error: "The server could not reach the database. Check APP_DATABASE_URL in the environment variables." }, { status: 503 });
  }
  const user = users.find(
    (u) => u.active && u.username === String(username ?? "").trim()
  );
  // The IP is shown with a refused sign-in, so the admin can see which network the person is on.
  const ip = clientIp(request.headers);
  const yourIp = ip ? ` Your IP: ${ip}` : "";
  // An "office only" user outside the office is told so, whatever password was typed.
  if (user && !ipAllowed(ip, await officeIpsFor(user))) {
    return NextResponse.json({ error: `${OFFICE_ONLY_MESSAGE}${yourIp}` }, { status: 403 });
  }
  const ok = user && verifyPassword(String(password ?? ""), user.passwordHash);
  if (!ok) {
    // Same message for a wrong username or password, plus a short delay.
    await new Promise((r) => setTimeout(r, 400));
    return NextResponse.json({ error: `Invalid username or password.${yourIp}` }, { status: 401 });
  }
  let refresh;
  try {
    refresh = await issueRefreshToken(user.id, requestMeta(request));
  } catch (error) {
    console.error("Login: could not create the refresh token", error);
    return NextResponse.json({ error: "Could not start the session. Check the refresh_tokens table (run the 20261204100000_refresh_tokens migration) and REFRESH_TOKEN_SECRET." }, { status: 503 });
  }
  return setAuthCookies(NextResponse.json(publicUser(user)), request, user, refresh.token);
}
