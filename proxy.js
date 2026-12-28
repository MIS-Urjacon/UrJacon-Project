import { NextResponse } from "next/server";
import { COOKIE_NAME, readSession } from "@/lib/auth";
import { canAccessPage, slugOf } from "@/lib/access";

// First line of defence: everything except the login page and the auth endpoints needs a valid ACCESS token
// (short life, 15 minutes by default). Route handlers re-check the user where it matters (see lib/session.js).
// Settings is admin-only.
//
// When the access token is missing or expired:
//   - a page is sent through /api/auth/refresh?next=<page>, which uses the 7-day refresh cookie to issue new tokens
//     and comes straight back (or goes to /login when the refresh token is gone / revoked);
//   - an API call gets 401 with code "token_expired"; the browser (lib/authFetch.js) refreshes and repeats the call;
//   - a GET API link opened as a page, frame or picture (a file link such as /api/files/...) is sent through the refresh like a page.
// The logo files are public too: the login page shows the logo before anyone is signed in.
const PUBLIC = ["/login", "/api/auth/login", "/api/auth/refresh", "/api/auth/logout", "/api/runo/webhook", "/api/website-lead", "/urjacon-logo-trim.png", "/urjacon-logo.png"];

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const session = await readSession(request.cookies.get(COOKIE_NAME)?.value);
  const isApi = pathname.startsWith("/api/");

  if (PUBLIC.includes(pathname)) {
    if (session && pathname === "/login") {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }
  if (!session) {
    // A file link opened in a tab / frame / <img> (not a fetch call) cannot refresh by itself: send it through the refresh too.
    const opened = request.method === "GET" && ["document", "iframe", "embed", "object", "image"].includes(request.headers.get("sec-fetch-dest") ?? "");
    if (isApi && !opened) return NextResponse.json({ error: "Not signed in", code: "token_expired" }, { status: 401 });
    const refresh = new URL("/api/auth/refresh", request.url);
    refresh.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(refresh);
  }
  if (pathname.startsWith("/settings") && session.r !== "admin") {
    return NextResponse.redirect(new URL("/", request.url));
  }
  // Role-based page access (see lib/access.js). Pages only; API routes re-check themselves.
  const slug = slugOf(pathname);
  if (!isApi && slug && !canAccessPage({ role: session.r, pages: session.p }, slug)) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
