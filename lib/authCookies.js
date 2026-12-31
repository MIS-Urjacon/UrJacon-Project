import { COOKIE_NAME, REFRESH_COOKIE_NAME, ACCESS_SECONDS, REFRESH_SECONDS, createSession, sessionCookieOptions, refreshCookieOptions } from "@/lib/auth";
import { officeIpsFor } from "@/lib/officeNetworks";

// Puts a fresh access token + refresh token on a response (login, refresh, password change).
export async function setAuthCookies(response, request, user, refreshToken) {
  response.cookies.set(COOKIE_NAME, await createSession({ ...user, officeIps: await officeIpsFor(user) }), sessionCookieOptions(request, { maxAge: ACCESS_SECONDS }));
  response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, refreshCookieOptions(request, { maxAge: REFRESH_SECONDS }));
  return response;
}

// Removes both cookies (logout, a failed refresh).
export function clearAuthCookies(response, request) {
  response.cookies.set(COOKIE_NAME, "", sessionCookieOptions(request, { maxAge: 0 }));
  response.cookies.set(REFRESH_COOKIE_NAME, "", refreshCookieOptions(request, { maxAge: 0 }));
  return response;
}
