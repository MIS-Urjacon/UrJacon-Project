"use client";
import { Fragment } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileSpreadsheet, LayoutDashboard, Settings } from "lucide-react";
import { STEPS } from "@/lib/steps";
import { useMe } from "@/lib/useMe";
import { canAccessPage } from "@/lib/access";
import { useSidebarCounts } from "@/lib/shellData";

// "LOAN PROCESS" -> "Loan process"
const groupLabel = (group) => (group ? group.charAt(0) + group.slice(1).toLowerCase() : "");

function NavLink({ href, active, icon: Icon, children, count, issues, onNavigate }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      onClick={onNavigate}
      className={`flex h-8 items-center gap-2.5 rounded-md px-2.5 text-[13px] transition-colors ${
        active ? "bg-slate-100 font-medium text-slate-900" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
      }`}
    >
      <Icon size={16} strokeWidth={1.75} className={`shrink-0 ${active ? "text-brand-dark" : "text-slate-400"}`} />
      <span className="min-w-0 flex-1 truncate">{children}</span>
      {typeof count === "number" && (
        <span className={`font-mono text-[11px] tabular-nums ${count === 0 ? "text-slate-300" : active ? "font-medium text-slate-700" : "text-slate-500"}`}>
          {count > 9999 ? "9999+" : count}
          {issues > 0 && <span className="text-rose-500" title="On an open issue (handled in Issues & Problems)">/{issues}</span>}
        </span>
      )}
    </Link>
  );
}

export default function Sidebar({ open = false, onClose }) {
  const pathname = usePathname();
  const me = useMe();
  const counts = useSidebarCounts(Boolean(me));
  // Only the pages this role may open; group headings follow the visible steps.
  const allowed = me ? STEPS.filter((s) => canAccessPage(me, s.slug)) : STEPS;
  const issuesPage = allowed.find((s) => s.slug === "issues-problems"); // shown right below Dashboard, not in its group
  const steps = allowed.filter((s) => s !== issuesPage);
  return (
    <>
    {open && <div className="fixed inset-0 z-[45] bg-slate-900/50 md:hidden" onClick={onClose} aria-hidden="true" />}
    <aside className={`${open ? "fixed inset-y-0 left-0 z-50 flex shadow-xl" : "hidden"} h-screen w-64 shrink-0 flex-col border-r border-slate-200 bg-white md:sticky md:top-0 md:z-auto md:flex md:shadow-none`}>
      <div className="flex h-14 items-center border-b border-slate-200 px-5">
        {/* The logo has its own white background: a white plate keeps it clean in dark mode too. */}
        <Link href="/dashboard" onClick={onClose} aria-label="UrjaCon, go to the dashboard" className="block rounded-lg" style={{ background: "#fff" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/urjacon-logo.png" alt="UrjaCon - apni bijli, apna control" width={906} height={509} className="block h-11 w-auto" />
        </Link>
      </div>

      <div className="px-3 pt-4">
        <NavLink href="/dashboard" active={pathname === "/dashboard"} icon={LayoutDashboard} onNavigate={onClose}>
          Dashboard
        </NavLink>
        {(!me || canAccessPage(me, "upload-mis")) && (
          <NavLink href="/upload-mis" active={pathname === "/upload-mis"} icon={FileSpreadsheet} onNavigate={onClose}>
            Upload MIS
          </NavLink>
        )}
        {issuesPage && (
          <NavLink href="/issues-problems" active={pathname === "/issues-problems"} icon={issuesPage.icon} count={counts[issuesPage.slug]} issues={counts[`${issuesPage.slug}~issues`]} onNavigate={onClose}>
            {issuesPage.label}
          </NavLink>
        )}
      </div>

      <nav className="no-scrollbar flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
        {steps.map((s, i) => (
          <Fragment key={s.slug}>
            {s.group !== steps[i - 1]?.group && (
              <div className="px-2.5 pb-1.5 pt-5 text-xs font-medium text-slate-500">{groupLabel(s.group)}</div>
            )}
            <NavLink href={`/${s.slug}`} active={pathname === `/${s.slug}`} icon={s.icon} count={s.slug === "quotation" ? undefined : counts[s.slug]} issues={counts[`${s.slug}~issues`]} onNavigate={onClose}>
              {s.label}
            </NavLink>
          </Fragment>
        ))}
      </nav>

      {me?.role === "admin" && (
        <div className="border-t border-slate-200 p-3">
          <NavLink href="/settings" active={pathname === "/settings"} icon={Settings} onNavigate={onClose}>
            Settings
          </NavLink>
        </div>
      )}
    </aside>
    </>
  );
}
