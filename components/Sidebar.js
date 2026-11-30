"use client";
import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Sun, Settings } from "lucide-react";
import { STEPS } from "@/lib/steps";
import { useMe } from "@/lib/useMe";
import { canAccessPage } from "@/lib/access";

// "LOAN PROCESS" -> "Loan process"
const groupLabel = (group) => (group ? group.charAt(0) + group.slice(1).toLowerCase() : "");

function NavLink({ href, active, icon: Icon, children, number }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${
        active ? "bg-slate-100 font-medium text-slate-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <Icon size={16} strokeWidth={1.75} className={`shrink-0 ${active ? "text-brand-dark" : "text-slate-400"}`} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {number && <span className={`font-mono text-[11px] tabular-nums ${active ? "text-slate-500" : "text-slate-300"}`}>{number}</span>}
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();
  const me = useMe();
  // Only the pages this role may open; group headings follow the visible steps.
  const steps = me ? STEPS.filter((s) => canAccessPage(me, s.slug)) : STEPS;
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
      <div className="flex h-14 items-center gap-2.5 border-b border-slate-200 px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-brand-dark text-white">
          <Sun size={16} strokeWidth={2} />
        </div>
        <div className="leading-tight">
          <div className="text-[15px] font-semibold tracking-tight text-slate-900">Urjacon</div>
          <div className="text-[11px] text-slate-500">PM Surya Ghar process</div>
        </div>
      </div>

      <div className="px-3 pt-4">
        <NavLink href="/dashboard" active={pathname === "/dashboard"} icon={LayoutDashboard}>
          Dashboard
        </NavLink>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {steps.map((s, i) => (
          <Fragment key={s.slug}>
            {s.group !== steps[i - 1]?.group && (
              <div className="px-2.5 pb-1.5 pt-5 text-xs font-medium text-slate-500">{groupLabel(s.group)}</div>
            )}
            <NavLink href={`/${s.slug}`} active={pathname === `/${s.slug}`} icon={s.icon} number={String(i + 1).padStart(2, "0")}>
              {s.label}
            </NavLink>
          </Fragment>
        ))}
      </nav>

      {me?.role === "admin" && (
        <div className="border-t border-slate-200 p-3">
          <NavLink href="/settings" active={pathname === "/settings"} icon={Settings}>
            Settings
          </NavLink>
        </div>
      )}
    </aside>
  );
}
