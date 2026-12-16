"use client";
import { useEffect, useState } from "react";
import { ROLE_LABEL } from "@/lib/access";
import { LogOut, Menu, Moon, Sun } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import GlobalSearch from "@/components/GlobalSearch";
import { useMe } from "@/lib/useMe";
import { useTheme } from "@/lib/useTheme";

export default function Topbar({ onMenu }) {
  const me = useMe();
  const { theme, toggle } = useTheme();
  const [today, setToday] = useState("");
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    );
  }, []);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }

  const initials = (me?.name ?? "")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-6 md:justify-end lg:px-8">
      <button
        type="button"
        onClick={onMenu}
        aria-label="Open menu"
        className="flex h-9 w-9 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 md:hidden"
      >
        <Menu size={20} />
      </button>
      <div className="mx-2 flex min-w-0 flex-1 md:mx-0 md:mr-4 md:flex-1">
        <GlobalSearch />
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden text-sm tabular-nums text-slate-500 sm:block">{today || " "}</div>
        <div className="hidden h-5 w-px bg-slate-200 sm:block" />
        <button
          type="button"
          onClick={toggle}
          aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          title={theme === "dark" ? "Light mode" : "Dark mode"}
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <NotificationBell />
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-700">
            {initials || "·"}
          </div>
          <div className="hidden leading-tight lg:block">
            <div className="text-sm font-medium text-slate-900">{me?.name ?? " "}</div>
            <div className="text-xs text-slate-500">{ROLE_LABEL[me?.role] ?? me?.role ?? " "}</div>
          </div>
        </div>
        <button
          onClick={logout}
          aria-label="Log out"
          title="Log out"
          className="flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <LogOut size={16} />
        </button>
      </div>
    </header>
  );
}
