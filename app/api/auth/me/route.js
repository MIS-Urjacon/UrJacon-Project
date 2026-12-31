import { NextResponse } from "next/server";
import { COOKIE_NAME, createSession, readSession, sessionCookieOptions } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { GRANTABLE_PAGES } from "@/lib/access";
import { canManagePageAssignment } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { clearAuthCookies } from "@/lib/authCookies";
import { officeIpsFor } from "@/lib/officeNetworks";

export async function GET(request) {
  const user = await getSession();
  if (user) {
    const defaults = await readAssigneeDefaults();
    const publicUser = {
      ...user,
      assignmentPages: GRANTABLE_PAGES.filter((slug) => canManagePageAssignment(user, slug, defaults)),
    };
    const res = NextResponse.json(publicUser);
    // A changed role / page access reaches proxy.js without a new sign-in: the access token is re-issued, with the
    // SAME expiry (this call never makes a session longer; only the refresh token does that).
    const token = await readSession(request.cookies.get(COOKIE_NAME)?.value);
    const officeIps = token ? await officeIpsFor(user) : undefined;
    if (token && (token.r !== user.role || JSON.stringify(token.p ?? null) !== JSON.stringify(user.pages ?? null) || JSON.stringify(token.o ?? null) !== JSON.stringify(officeIps ?? null))) {
      res.cookies.set(COOKIE_NAME, await createSession({ ...user, officeIps }, { exp: token.exp }), sessionCookieOptions(request, { maxAge: Math.max(1, Math.floor((token.exp - Date.now()) / 1000)) }));
    }
    return res;
  }
  // Token is valid but the user was removed or deactivated: clear the cookies so /login opens.
  return clearAuthCookies(NextResponse.json({ error: "Not signed in" }, { status: 401 }), request);
}
