"use client";
import "@/lib/authFetch"; // refreshes the 15-minute access token behind the scenes (see lib/authFetch.js)
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import PictureLinks from "@/components/steps/PictureLinks";
import { useMe } from "@/lib/useMe";
import { canAccessPage, slugOf } from "@/lib/access";

// The signed-in frame. Access is re-read from the server, so a changed page list
// applies without signing in again (proxy.js only knows the list at sign-in time).
function Frame({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const me = useMe();
  const [navOpenAt, setNavOpenAt] = useState(null); // route where the phone drawer was opened
  const navOpen = navOpenAt === pathname; // navigation closes it without a state-setting effect
  useEffect(() => {
    const slug = slugOf(pathname);
    // The dashboard is the access-denied fallback. Never replace it with itself:
    // a stale user/access snapshot must not turn into an endless full-page reload loop.
    if (me && pathname !== "/dashboard" && slug && !canAccessPage(me, slug)) {
      router.replace("/dashboard");
    }
  }, [me, pathname, router]);
  return (
    <>
      <Sidebar open={navOpen} onClose={() => setNavOpenAt(null)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onMenu={() => setNavOpenAt(pathname)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
      <PictureLinks />
    </>
  );
}

// The app frame (sidebar + top bar). The login page is shown on its own.
export default function Shell({ children }) {
  const pathname = usePathname();
  if (pathname === "/login") return <main className="flex-1">{children}</main>;
  return <Frame>{children}</Frame>;
}
