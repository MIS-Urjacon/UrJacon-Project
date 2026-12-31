// Browser side of the 15-minute access token. When an API call is answered with 401 "token_expired", the page asks
// /api/auth/refresh for new tokens (using the 7-day refresh cookie) and repeats the call once, so the person never
// notices. If the refresh token is gone or revoked, the person is sent to /login.
// Installed once by components/Shell.js. It touches only same-site /api/ calls, and not the auth endpoints themselves.
import { refreshAfterMutation } from "@/lib/shellData";

const SKIP = ["/api/auth/login", "/api/auth/refresh", "/api/auth/logout"];

if (typeof window !== "undefined" && !window.__urjaconAuthFetch) {
  window.__urjaconAuthFetch = true;
  const original = window.fetch.bind(window);
  let refreshing = null; // one refresh at a time, shared by calls that fail together

  const refresh = () => {
    refreshing ??= original("/api/auth/refresh", { method: "POST", credentials: "same-origin", cache: "no-store" })
      .then((response) => response.ok)
      .catch(() => false)
      .finally(() => setTimeout(() => { refreshing = null; }, 0));
    return refreshing;
  };

  window.fetch = async (input, init) => {
    let url;
    try {
      url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url, window.location.origin);
    } catch {
      return original(input, init);
    }
    if (url.origin !== window.location.origin || !url.pathname.startsWith("/api/") || SKIP.includes(url.pathname)) return original(input, init);
    const again = input instanceof Request ? input.clone() : input; // a request body can only be sent once
    let response = await original(input, init);
    if (response.status === 401) {
      const body = await response.clone().json().catch(() => null);
      if (body?.code !== "token_expired") return response;
      if (await refresh()) response = await original(again, init);
      else if (window.location.pathname !== "/login") window.location.assign("/login");
    }
    if (response.status === 403 && window.location.pathname !== "/login") {
      const body = await response.clone().json().catch(() => null);
      if (body?.code === "office_only") window.location.assign("/login?office=1"); // left the office network
    }
    if (response.ok) refreshAfterMutation(url.pathname, init?.method ?? input?.method ?? "GET");
    return response;
  };
}
export {};
