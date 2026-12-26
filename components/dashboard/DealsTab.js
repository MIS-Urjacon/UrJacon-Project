"use client";
import Link from "next/link";
import { AlarmClock, BriefcaseBusiness, CheckCircle2, CircleAlert, Clock3, Hourglass, Inbox } from "lucide-react";
import * as T from "@/components/tableStyles";
import { Pill } from "@/components/ui";
import { formatDelay } from "@/lib/tatTiming";
import TeamTable from "@/components/dashboard/TeamTable";
import { Columns, Donut, Gauge, withOther } from "@/components/dashboard/charts";
import { BarList, Card, count, DayChart, duration, Empty, money, shortDate, Skeleton, Tile } from "@/components/dashboard/parts";

const GROUPS = [
  ["process", "Documents to payment", "/document-receive"],
  ["loan", "Loan", "/bank-file-ready"],
  ["cash", "Cash", "/cash-ask-payment"],
  ["payment", "Payment gate", "/cash-receipt"],
  ["installation", "Installation", "/assign-installer"],
  ["closure", "Closure", "/balance-clearance"],
];

const delayed = (row) => (row.delayed
  ? <span className={`font-medium ${T.TONE.red}`} title={`On average ${formatDelay(row.averageDelayMs, "hours")} late (working hours)`}>{count(row.delayed)}</span>
  : <span className="text-slate-400">0</span>);
const typical = (row) => <span className="text-slate-600">{duration(row.typicalMs)}</span>;

const COLUMNS = [
  { key: "pending", label: "Pending now", hint: "Work waiting with this person right now", bar: true },
  { key: "overdue", label: "Overdue now", hint: "Pending work past its Planned Date (pages with a TAT)", tone: "red" },
  { key: "completed", label: "Completed", hint: "Steps submitted in the chosen period" },
  { key: "onTime", label: "On time", hint: "Completed by the Planned Date" },
  { key: "delayed", label: "Delayed", hint: "Completed after the Planned Date", cell: delayed },
  { key: "averageDelayMs", label: "Average delay", hint: "How late the delayed steps were, in working hours", cell: (row) => <span className="text-slate-600">{row.delayed ? formatDelay(row.averageDelayMs, "hours") : "—"}</span> },
  { key: "noTat", label: "No TAT set", hint: "Completed on a page with no TAT rule, so it cannot be called on time or late", cell: (row) => <span className="text-slate-500">{count(row.noTat)}</span> },
  { key: "typicalMs", label: "Typical time", hint: "Half of the completed steps took less than this, from arriving on the page to submit", cell: typical },
];

function PersonPages({ row }) {
  const head = "px-3 pb-2 text-right text-xs font-medium text-slate-500 first:pl-0 first:text-left";
  const td = "whitespace-nowrap px-3 py-1.5 text-right tabular-nums text-slate-700 first:pl-0 first:text-left";
  return (
    <table className="w-full max-w-4xl text-[13px]">
      <thead><tr>{["Page", "Pending", "Waiting since", "Overdue", "Completed", "On time", "Delayed", "Typical time"].map((label) => <th key={label} className={head}>{label}</th>)}</tr></thead>
      <tbody>
        {row.pages.map((page) => (
          <tr key={page.step}>
            <td className={td}><Link href={`/${page.slug}`} className="text-slate-800 hover:text-brand-dark hover:underline">{page.label}</Link></td>
            <td className={td}>{count(page.pending)}</td>
            <td className={td}>{page.pending ? shortDate(page.oldest) : "—"}</td>
            <td className={`${td} ${page.overdue ? T.TONE.red : ""}`}>{page.tat ? count(page.overdue) : "—"}</td>
            <td className={td}>{count(page.completed)}</td>
            <td className={td}>{page.tat ? count(page.onTime) : "—"}</td>
            <td className={td}>{page.tat ? delayed(page) : "—"}</td>
            <td className={td}>{duration(page.typicalMs)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default function DealsTab({ data, summary }) {
  const loading = !data;
  const total = data?.total ?? {};
  const counts = summary?.counts;
  const period = data?.period.label ?? "";
  const measured = (total.onTime ?? 0) + (total.delayed ?? 0);
  const waiting = [...(data?.pages ?? [])].filter((page) => page.pending).sort((a, b) => b.pending - a.pending);
  const balance = summary?.balance;
  const payment = counts ? [
    { label: "Loan", count: counts.activeLoanCases },
    { label: "Cash", count: counts.activeCashCases },
    { label: "Subsidy cheque or not set", count: Math.max(0, counts.activeCases - counts.activeLoanCases - counts.activeCashCases) },
  ] : [];
  const who = data?.everyone ? "" : "Your ";

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile loading={!summary} icon={BriefcaseBusiness} label="Active deals" value={count(counts?.activeCases)} note={`${count(counts?.activeLoanCases)} loan, ${count(counts?.activeCashCases)} cash`} />
        <Tile loading={loading} icon={Inbox} label="Pending steps" value={count(total.pending)} note={total.unassigned ? `${count(total.unassigned)} with no one assigned` : "All assigned"} />
        <Tile loading={loading} icon={AlarmClock} tone={total.overdue ? "red" : undefined} label="Overdue now" value={count(total.overdue)} note="Past the Planned Date" />
        <Tile loading={loading} icon={CircleAlert} tone={total.onIssue ? "amber" : undefined} label="On an open issue" value={count(total.onIssue)} note="Waiting in Issues & Problems" href="/issues-problems" />
        <Tile loading={loading} icon={CheckCircle2} tone="green" label="Completed" value={count(total.completed)} note={`Steps, ${period.toLowerCase()}`} />
        <Tile loading={loading} icon={Hourglass} tone={total.delayed ? "red" : undefined} label="Completed late" value={count(total.delayed)} note={measured ? `Of ${count(measured)} steps that have a TAT` : "No step with a TAT was completed"} />
      </div>

      {data?.everyone && data.tatPages.length < 10 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-900">
          <Clock3 size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            {data.tatPages.length
              ? <>Only {data.tatPages.join(" and ")} {data.tatPages.length === 1 ? "has" : "have"} a TAT, so overdue and delayed are counted on {data.tatPages.length === 1 ? "that page" : "those pages"} only. </>
              : <>No page has a TAT, so overdue and delayed cannot be counted. </>}
            Set the other pages in Settings, TAT.
          </span>
        </div>
      )}

      <TeamTable
        title={data?.everyone === false ? "Your work" : "Team work"}
        note={data ? `Pending is as of now. Completed is ${period.toLowerCase()}. Open a person to see each page${data.everyone ? "; work shared by two people counts for both" : ""}.` : ""}
        rows={data?.people ?? []}
        columns={COLUMNS}
        detail={(row) => <PersonPages row={row} />}
        loading={loading}
        everyone={data?.everyone}
      />

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 lg:grid-cols-3">
        <Card title="Active deals by payment mode">
          {!summary ? <Skeleton rows={4} /> : <Donut rows={payment} what="active deals" empty="No active deals." />}
        </Card>
        <Card title="Active deals by state">
          {!summary ? <Skeleton rows={4} /> : <Donut rows={withOther(summary.stateCounts)} what="active deals" empty="No active deals." />}
        </Card>
        <Card title="Completed on time" note={`${period}, pages that have a TAT`} className="md:max-lg:col-span-2">
          {loading ? <Skeleton rows={4} /> : <Gauge value={total.onTime} rest={total.delayed} label="On time" restLabel="Delayed" empty="No step with a TAT was completed in this period." />}
        </Card>
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <Card title={`${who}${who ? "p" : "P"}ending by page`} note="Largest queue first, with the date its oldest deal arrived">
          {loading ? <Skeleton rows={8} /> : (
            <BarList
              limit={14}
              empty="Nothing is pending."
              rows={waiting.map((page) => ({ label: page.label, count: page.pending, href: `/${page.slug}`, note: page.overdue ? `${page.overdue} overdue` : `since ${shortDate(page.oldest)}` }))}
            />
          )}
        </Card>
        <div className="space-y-4 sm:space-y-5">
          <Card title="Steps completed per day" note={data?.period.chartLabel}>
            {loading ? <Skeleton rows={5} /> : <DayChart rows={data.daily} what="steps" />}
          </Card>
          <Card title="Needs attention" note="Most overdue first, then steps saved on hold" aside={data?.attentionCount > data?.attention.length ? `${data.attention.length} of ${count(data.attentionCount)}` : ""}>
            {loading ? <Skeleton rows={5} /> : !data.attention.length ? <Empty>Nothing is overdue or on hold.</Empty> : (
              <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                {data.attention.map((item) => (
                  <li key={`${item.id}-${item.page}`}>
                    <Link href={`/${item.slug}?q=${encodeURIComponent(item.id)}`} className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50 sm:px-5">
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-medium text-slate-900">{item.customer || item.id}</span>
                        <span className="block truncate text-xs text-slate-500">{item.page}{item.people && ` · ${item.people}`}</span>
                      </span>
                      <Pill color={item.overdue ? "red" : "amber"}>{item.overdue ? `${formatDelay(item.lateMs, item.unit)} late` : "On hold"}</Pill>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <Card title="Active deals by stage" note="In the order a deal moves">
          {!summary ? <Skeleton rows={6} /> : <Columns rows={GROUPS.map(([key, label, href]) => ({ label, count: counts.groupCounts[key], href }))} />}
        </Card>
        <Card title="Balance to collect" note={balance ? `${count(balance.count)} deals, ${money(balance.remaining)} remaining` : ""}>
          {!summary ? <Skeleton rows={4} /> : !balance.rows.length ? <Empty>No pending balance.</Empty> : (
            <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
              {balance.rows.map((row) => (
                <li key={row.id}>
                  <Link href={`/balance-clearance?q=${encodeURIComponent(row.id)}`} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px] transition-colors hover:bg-slate-50 sm:px-5">
                    <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{row.customer}</span><span className="block text-xs text-slate-500">{money(row.received)} of {money(row.total)} received</span></span>
                    <span className="shrink-0 font-medium tabular-nums text-slate-900">{money(row.remaining)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
