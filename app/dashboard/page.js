"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeIndianRupee,
  CheckCircle2,
  Clock3,
  Flame,
  FolderKanban,
  Landmark,
  MapPinned,
  RefreshCw,
  TriangleAlert,
  UsersRound,
  Wrench,
} from "lucide-react";
import { DateCell, Pill } from "@/components/ui";
import { STAGE_LABEL } from "@/lib/workflow";
import { GROUP_STAGES } from "@/lib/dashboardSummary";
import { STEPS } from "@/lib/steps";

const GROUPS = [
  { key: "process", label: "Core process", hint: "Documents → PMSG → survey → payment", stages: GROUP_STAGES.process, icon: FolderKanban, color: "bg-sky-500" },
  { key: "loan", label: "Loan process", hint: "Bank file to dispatch", stages: GROUP_STAGES.loan, icon: Landmark, color: "bg-indigo-500" },
  { key: "cash", label: "Cash process", hint: "Payment collection and approval", stages: GROUP_STAGES.cash, icon: BadgeIndianRupee, color: "bg-amber-500" },
  { key: "payment", label: "Payment gate", hint: "Cheque documents and signed receipt", stages: GROUP_STAGES.payment, icon: BadgeIndianRupee, color: "bg-orange-500" },
  { key: "installation", label: "Installation", hint: "Installer to tariff check", stages: GROUP_STAGES.installation, icon: Wrench, color: "bg-violet-500" },
  { key: "closure", label: "Closure", hint: "Warranty and final handover", stages: GROUP_STAGES.closure, icon: CheckCircle2, color: "bg-emerald-500" },
];

function fetchDashboardData() {
  return fetch("/api/dashboard", { cache: "no-store" }).then((response) => {
    if (!response.ok) throw new Error("Could not load the dashboard");
    return response.json();
  });
}

export default function DashboardPage() {
  const [summary, setSummary] = useState(null); // counts + top priorities + recent activity, worked out by GET /api/dashboard
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [asOf, setAsOf] = useState(null);

  useEffect(() => {
    let active = true;
    fetchDashboardData()
      .then((data) => {
        if (!active) return;
        setSummary(data);
        setAsOf(Date.now());
        setLoading(false);
      })
      .catch((loadError) => {
        if (!active) return;
        setError(loadError.message);
        setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function refresh() {
    setRefreshing(true);
    setError("");
    try {
      const data = await fetchDashboardData();
      setSummary(data);
      setAsOf(Date.now());
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setRefreshing(false);
    }
  }

  const dashboard = useMemo(() => dashboardView(summary), [summary]);

  return (
    <div className="mx-auto max-w-[1400px] space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">Operations command center</div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Business Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Live view of lead conversion, case workload, delays and the complete solar delivery pipeline.</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden text-right text-xs text-slate-400 sm:block">
            <div>Last refreshed</div>
            <div className="font-medium text-slate-600">{asOf ? formatDateTime(asOf) : "Loading..."}</div>
          </div>
          <button onClick={refresh} disabled={refreshing} className="inline-flex h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 shadow-sm transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-dark disabled:opacity-60">
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} /> Refresh
          </button>
        </div>
      </div>

      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard loading={loading} icon={UsersRound} label="Open Leads" value={dashboard.openLeads} sub={`${dashboard.interestedLeads} interested · ${dashboard.dueLeads} follow-ups due`} accent="brand" href="/leads" />
        <MetricCard loading={loading} icon={FolderKanban} label="Active Cases" value={dashboard.activeCases} sub={`${dashboard.activeLoanCases} loan · ${dashboard.activeCashCases} cash`} accent="blue" href="/name-check" />
        <MetricCard loading={loading} icon={TriangleAlert} label="Needs Attention" value={dashboard.attentionCount} sub={`${dashboard.holdCases} on hold · ${dashboard.overdueCases} overdue`} accent="rose" href="#priority-queue" />
        <MetricCard loading={loading} icon={CheckCircle2} label="Completed" value={dashboard.completedCases} sub={`${dashboard.conversionRate}% lead conversion`} accent="green" />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.55fr_0.95fr]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900">Operational pipeline</h2>
              <p className="mt-1 text-sm text-slate-500">Where every active lead and case is waiting right now.</p>
            </div>
            <Pill color="blue">{dashboard.totalLiveWork} live items</Pill>
          </div>
          <div className="mt-6 space-y-5">
            <PipelineRow icon={UsersRound} label="Lead qualification" hint="Open leads before confirmation" count={dashboard.openLeads} total={dashboard.totalLiveWork} color="bg-brand" href="/leads" />
            {GROUPS.map((group) => (
              <PipelineRow key={group.key} icon={group.icon} label={group.label} hint={group.hint} count={dashboard.groupCounts[group.key]} total={dashboard.totalLiveWork} color={group.color} href={groupHref(group)} />
            ))}
          </div>
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-5 sm:grid-cols-4">
            <MiniMetric label="New leads" value={dashboard.leadStageCounts.new} />
            <MiniMetric label="Contacted" value={dashboard.leadStageCounts.contacted} />
            <MiniMetric label="Quotation sent" value={dashboard.leadStageCounts.quotation} />
            <MiniMetric label="Documents ready" value={dashboard.leadStageCounts.documentsReady} />
          </div>
        </section>

        <section id="priority-queue" className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
            <div><h2 className="font-bold text-slate-900">Priority queue</h2><p className="mt-1 text-sm text-slate-500">Items requiring immediate follow-up.</p></div>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600"><TriangleAlert size={18} /></span>
          </div>
          <div className="divide-y divide-slate-100">
            {loading && Array.from({ length: 4 }).map((_, index) => <div key={index} className="px-6 py-4"><div className="skeleton h-10 w-full" /></div>)}
            {!loading && dashboard.priorities.map((item) => <PriorityItem key={item.key} item={item} />)}
            {!loading && dashboard.attentionCount === 0 && (
              <div className="flex flex-col items-center px-6 py-12 text-center"><span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 size={22} /></span><div className="mt-3 font-semibold text-slate-700">Nothing urgent</div><p className="mt-1 text-sm text-slate-400">No overdue work, holds or due follow-ups.</p></div>
            )}
          </div>
          {dashboard.attentionCount > 6 && <div className="border-t border-slate-100 px-6 py-3 text-center text-xs font-medium text-slate-400">+{dashboard.attentionCount - 6} more attention items</div>}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-[0.9fr_0.9fr_1.2fr]">
        <BreakdownCard title="Lead health" subtitle="Open lead status mix">
          <DonutSummary total={dashboard.openLeads} centerLabel="open" segments={[
            { label: "Interested", value: dashboard.temperatureCounts.Interested, color: "#10b981" },
            { label: "Follow up Required", value: dashboard.temperatureCounts["Follow up Required"], color: "#f59e0b" },
            { label: "Not Interested", value: dashboard.temperatureCounts["Not Interested"], color: "#f43f5e" },
          ]} />
        </BreakdownCard>
        <BreakdownCard title="Payment mode" subtitle="Cases after payment decision">
          <DonutSummary total={dashboard.loanCases + dashboard.cashCases} centerLabel="decided" segments={[
            { label: "Loan", value: dashboard.loanCases, color: "#6366f1" },
            { label: "Cash", value: dashboard.cashCases, color: "#2fa89a" },
          ]} />
        </BreakdownCard>
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-start justify-between"><div><h2 className="font-bold text-slate-900">Delivery health</h2><p className="mt-1 text-sm text-slate-500">Progress and completion indicators.</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-dark"><Wrench size={18} /></span></div>
          <div className="mt-6 space-y-5">
            <HealthBar label="Lead conversion" value={dashboard.convertedLeads} total={dashboard.totalLeads} color="bg-brand" />
            <HealthBar label="Cases completed" value={dashboard.completedCases} total={dashboard.totalCases} color="bg-emerald-500" />
            <HealthBar label="Installation workload" value={dashboard.groupCounts.installation} total={dashboard.activeCases} color="bg-violet-500" />
          </div>
          <div className="mt-6 rounded-xl bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm"><span className="text-slate-500">Cases on hold</span><span className="font-bold text-slate-800">{dashboard.holdCases}</span></div>
            <div className="mt-3 flex items-center justify-between text-sm"><span className="text-slate-500">Past planned date</span><span className="font-bold text-slate-800">{dashboard.overdueCases}</span></div>
          </div>
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5"><div><h2 className="font-bold text-slate-900">Balance collection</h2><p className="mt-1 text-sm text-slate-500">Warranty stays blocked until the remaining balance is zero.</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-50 text-orange-600"><BadgeIndianRupee size={18} /></span></div>
          <div className="grid grid-cols-2 gap-3 px-6 pt-5">
            <MiniMetric label={`Pending balance · ${dashboard.balance.count} cases`} value={loading ? "..." : money(dashboard.balance.remaining)} />
            <MiniMetric label="Cases with balance" value={dashboard.balance.count} />
          </div>
          <div className="overflow-x-auto">
            <table className="mt-3 w-full min-w-[420px] text-left text-[13px]">
              <thead><tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><th className="px-6 py-3">Case</th><th className="px-4 py-3 text-right">Total</th><th className="px-4 py-3 text-right">Received</th><th className="px-6 py-3 text-right">Remaining</th></tr></thead>
              <tbody>
                {!loading && dashboard.balance.rows.map((row) => (
                  <tr key={row.id}><td className="border-t border-slate-100 px-6 py-3"><Link href="/balance-clearance" className="font-mono text-xs font-bold text-brand-dark hover:underline">{row.id}</Link><div className="font-medium text-slate-700">{row.customer}</div></td><td className="border-t border-slate-100 px-4 py-3 text-right text-slate-600">{money(row.total)}</td><td className="border-t border-slate-100 px-4 py-3 text-right font-medium text-emerald-700">{money(row.received)}</td><td className="border-t border-slate-100 px-6 py-3 text-right font-bold text-rose-600">{money(row.remaining)}</td></tr>
                ))}
              </tbody>
            </table>
            {!loading && dashboard.balance.rows.length === 0 && <div className="py-10 text-center text-sm text-slate-400">No pending balance</div>}
          </div>
          {dashboard.balance.count > dashboard.balance.rows.length && <div className="border-t border-slate-100 px-6 py-3 text-center text-xs font-medium text-slate-400">+{dashboard.balance.count - dashboard.balance.rows.length} more cases</div>}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <div className="flex items-start justify-between"><div><h2 className="font-bold text-slate-900">State workload</h2><p className="mt-1 text-sm text-slate-500">Active cases by state.</p></div><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600"><MapPinned size={18} /></span></div>
          <div className="mt-6 space-y-4">
            {dashboard.stateCounts.map((row) => <HealthBar key={row.label} label={row.label} value={row.count} total={dashboard.activeCases} color="bg-brand" />)}
            {!loading && dashboard.stateCounts.length === 0 && <div className="py-8 text-center text-sm text-slate-400">No active cases</div>}
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
        <div className="flex items-start justify-between border-b border-slate-100 px-6 py-5"><div><h2 className="font-bold text-slate-900">Recent activity</h2><p className="mt-1 text-sm text-slate-500">Latest lead updates and completed process steps.</p></div><Clock3 size={18} className="mt-1 text-slate-400" /></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead><tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500"><th className="px-6 py-3">Activity</th><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Owner</th><th className="px-4 py-3">Time</th><th className="px-6 py-3 text-right">Open</th></tr></thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, index) => <tr key={index}><td colSpan="5" className="border-t border-slate-100 px-6 py-4"><div className="skeleton h-5 w-full" /></td></tr>)}
              {!loading && dashboard.recentActivity.map((item) => (
                <tr key={item.key} className="transition hover:bg-slate-50/70"><td className="border-t border-slate-100 px-6 py-4"><div className="font-semibold text-slate-700">{item.title}</div><div className="mt-0.5 text-xs text-slate-400">{item.detail}</div></td><td className="border-t border-slate-100 px-4 py-4"><div className="font-medium text-slate-700">{item.customer}</div><div className="text-xs text-slate-400">{item.reference}</div></td><td className="border-t border-slate-100 px-4 py-4 text-slate-500">{item.owner || "-"}</td><td className="border-t border-slate-100 px-4 py-4"><DateCell value={item.time} /></td><td className="border-t border-slate-100 px-6 py-4 text-right"><Link href={item.href} className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-brand-100 hover:bg-brand-50 hover:text-brand-dark"><ArrowUpRight size={15} /></Link></td></tr>
              ))}
            </tbody>
          </table>
          {!loading && dashboard.recentActivity.length === 0 && <div className="py-12 text-center text-sm text-slate-400">Activity will appear when leads and cases are updated.</div>}
        </div>
      </section>
    </div>
  );
}

// The server's answer, with every number present (zero until it arrives) and each row's link worked out.
const EMPTY_COUNTS = {
  openLeads: 0, convertedLeads: 0, activeCases: 0, completedCases: 0, dueLeads: 0, interestedLeads: 0, holdCases: 0, overdueCases: 0,
  loanCases: 0, cashCases: 0, activeLoanCases: 0, activeCashCases: 0, totalLeads: 0, totalCases: 0, conversionRate: 0, totalLiveWork: 0, attentionCount: 0,
  groupCounts: Object.fromEntries(GROUPS.map((group) => [group.key, 0])),
  leadStageCounts: { new: 0, contacted: 0, quotation: 0, documentsReady: 0 },
  temperatureCounts: { Interested: 0, "Follow up Required": 0, "Not Interested": 0 },
};
const EMPTY_BALANCE = { count: 0, remaining: 0, rows: [] };
const rowHref = (item) => (item.stage ? stageHref(item.stage) : "/leads");
function dashboardView(summary) {
  const counts = summary?.counts ?? EMPTY_COUNTS;
  return {
    ...counts,
    balance: summary?.balance ?? EMPTY_BALANCE,
    stateCounts: summary?.stateCounts ?? [],
    priorities: (summary?.priorities ?? []).map((item) => ({ ...item, href: rowHref(item) })),
    recentActivity: (summary?.recentActivity ?? []).map((item) => ({ ...item, href: rowHref(item) })),
  };
}

function MetricCard({ loading, icon: Icon, label, value, sub, accent, href }) {
  const colors = { brand: "bg-brand-50 text-brand-dark", blue: "bg-sky-50 text-sky-600", rose: "bg-rose-50 text-rose-600", green: "bg-emerald-50 text-emerald-600" };
  const content = <><div className="flex items-start justify-between"><div><div className="text-sm font-medium text-slate-500">{label}</div>{loading ? <div className="skeleton mt-3 h-8 w-20" /> : <div className="mt-2 text-[30px] font-bold leading-none tracking-tight text-slate-900">{value}</div>}</div><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${colors[accent]}`}><Icon size={19} /></span></div><div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400"><span>{sub}</span>{href && <ArrowUpRight size={14} />}</div></>;
  return href ? <Link href={href} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition hover:-translate-y-0.5 hover:border-brand-100 hover:shadow-md">{content}</Link> : <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)]">{content}</div>;
}

function PipelineRow({ icon: Icon, label, hint, count, total, color, href }) {
  const percentage = total ? Math.round((count / total) * 100) : 0;
  return <Link href={href} className="group grid grid-cols-[42px_1fr_auto] items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 text-slate-500 transition group-hover:bg-brand-50 group-hover:text-brand-dark"><Icon size={18} /></span><div><div className="flex items-center justify-between gap-3"><div><span className="text-sm font-semibold text-slate-700">{label}</span><span className="ml-2 hidden text-xs text-slate-400 sm:inline">{hint}</span></div><span className="text-xs font-medium text-slate-400">{percentage}%</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} /></div></div><div className="min-w-10 text-right text-xl font-bold text-slate-800">{count}</div></Link>;
}

function MiniMetric({ label, value }) { return <div className="rounded-xl bg-slate-50 px-3 py-3"><div className="text-lg font-bold text-slate-800">{value}</div><div className="mt-0.5 text-xs text-slate-400">{label}</div></div>; }

function PriorityItem({ item }) { return <Link href={item.href} className="group flex items-center gap-3 px-6 py-4 transition hover:bg-slate-50"><span className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color === "rose" || item.color === "red" ? "bg-rose-500" : "bg-amber-500"}`} /><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><span className="truncate text-sm font-semibold text-slate-700">{item.title}</span><span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{item.type}</span></div><div className="mt-0.5 truncate text-xs text-slate-400">{item.meta}</div></div><div className="text-right text-xs text-slate-400"><DateCell value={item.time} /></div><ArrowUpRight size={14} className="text-slate-300 group-hover:text-brand" /></Link>; }

function BreakdownCard({ title, subtitle, children }) { return <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)]"><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-sm text-slate-500">{subtitle}</p>{children}</section>; }

function DonutSummary({ total, centerLabel, segments }) {
  let offset = 0;
  const stops = segments.map((segment) => { const start = total ? (offset / total) * 100 : 0; offset += segment.value; const end = total ? (offset / total) * 100 : 0; return `${segment.color} ${start}% ${end}%`; });
  const background = total ? `conic-gradient(${stops.join(", ")})` : "#e2e8f0";
  return <div className="mt-6 flex items-center gap-6"><div className="relative h-28 w-28 shrink-0 rounded-full" style={{ background }}><div className="absolute inset-[13px] flex flex-col items-center justify-center rounded-full bg-white"><span className="text-2xl font-bold text-slate-800">{total}</span><span className="text-[10px] uppercase tracking-wide text-slate-400">{centerLabel}</span></div></div><div className="flex-1 space-y-3">{segments.map((segment) => <div key={segment.label} className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-slate-500"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: segment.color }} />{segment.label}</span><span className="font-bold text-slate-700">{segment.value}</span></div>)}</div></div>;
}

function HealthBar({ label, value, total, color }) { const percentage = total ? Math.round((value / total) * 100) : 0; return <div><div className="mb-2 flex items-center justify-between text-sm"><span className="font-medium text-slate-600">{label}</span><span className="font-bold text-slate-700">{percentage}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} /></div><div className="mt-1.5 text-xs text-slate-400">{value} of {total}</div></div>; }

function stageHref(stage) { const step = STEPS.find((item) => item.slug !== "leads" && item.title === STAGE_LABEL[stage]); return step ? `/${step.slug}` : "/dashboard"; }
function groupHref(group) { return stageHref(group.stages[0]); }
function money(value) { return `₹${Number(value || 0).toLocaleString("en-IN")}`; }
function formatDateTime(value) { return new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }); }
