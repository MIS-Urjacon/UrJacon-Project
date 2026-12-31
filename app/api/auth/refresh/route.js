import { NextResponse } from "next/server";
import { REFRESH_COOKIE_NAME } from "@/lib/auth";
import { readUsers } from "@/lib/users";
import { rotateRefreshToken, revokeRefreshToken, requestMeta } from "@/lib/refreshTokens";
import { setAuthCookies, clearAuthCookies } from "@/lib/authCookies";
import { clientIp, ipAllowed, OFFICE_ONLY_MESSAGE } from "@/lib/officeIp";
import { officeIpsFor } from "@/lib/officeNetworks";

// Trades the refresh cookie for a new access token (and a new refresh token). Public in proxy.js: it is the way
// back in when the 15-minute access token has expired.
//   POST            -> JSON { ok: true }, used by the browser when an API call answered "token_expired"
//   GET ?next=/path -> redirect back to that page, used by proxy.js when a page is opened with an expired access token
// Both answer 401 (POST) / go to /login (GET) and clear the cookies when the refresh token is missing, expired,
// revoked, or the user is deleted or deactivated.
async function refresh(request) {
  const old = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  const rotated = await rotateRefreshToken(old, requestMeta(request)).catch((error) => {
    console.error("Refresh failed", error);
    return null;
  });
  if (!rotated) return null;
  const user = (await readUsers()).find((u) => u.id === rotated.userId);
  if (!user || !user.active) {
    await revokeRefreshToken(rotated.token);
    return null;
  }
  if (!ipAllowed(clientIp(request.headers), await officeIpsFor(user))) {
    await revokeRefreshToken(rotated.token);
    return { blocked: true };
  }
  return { user, token: rotated.token };
}

// Only paths inside this site, never the auth endpoints themselves.
function safeNext(value) {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") && !value.startsWith("/api/auth") ? value : "/dashboard";
}

export async function POST(request) {
  const result = await refresh(request);
  if (result?.blocked) return clearAuthCookies(NextResponse.json({ error: OFFICE_ONLY_MESSAGE, code: "session_expired" }, { status: 401 }), request);
  if (!result) return clearAuthCookies(NextResponse.json({ error: "Session expired", code: "session_expired" }, { status: 401 }), request);
  return setAuthCookies(NextResponse.json({ ok: true }), request, result.user, result.token);
}

export async function GET(request) {
  const result = await refresh(request);
  if (!result || result.blocked) return clearAuthCookies(NextResponse.redirect(new URL(result ? "/login?office=1" : "/login", request.url)), request);
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  return setAuthCookies(NextResponse.redirect(new URL(next, request.url)), request, result.user, result.token);
}
