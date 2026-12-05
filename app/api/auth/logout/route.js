import { NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME } from "@/lib/auth";
import { revokeRefreshToken } from "@/lib/refreshTokens";
import { clearAuthCookies } from "@/lib/authCookies";

// Public in proxy.js so logging out also works when the access token has already expired.
// The refresh token is revoked in the database, so it cannot be used again even if someone copied it.
export async function POST(request) {
  await revokeRefreshToken(request.cookies.get(REFRESH_COOKIE_NAME)?.value).catch((error) => console.error("Logout: could not revoke", error));
  return clearAuthCookies(NextResponse.json({ ok: true }), request);
}
