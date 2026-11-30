"use client";
import { useEffect, useState } from "react";
import { ROLE_LABEL } from "@/lib/access";
import { LogOut } from "lucide-react";
import NotificationBell from "@/components/NotificationBell";
import { useMe } from "@/lib/useMe";

export default function Topbar() {
  const me = useMe();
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
    <header className="sticky top-0 z-40 flex h-14 items-center justify-end border-b border-slate-200 bg-white px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="text-sm tabular-nums text-slate-500">{today || " "}</div>
        <div className="h-5 w-px bg-slate-200" />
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
