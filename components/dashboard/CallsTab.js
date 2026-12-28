"use client";
import Link from "next/link";
import { PhoneCall, PhoneForwarded, PhoneIncoming, PhoneMissed, PhoneOff, PhoneOutgoing } from "lucide-react";
import { DateCell } from "@/components/ui";
import TeamTable from "@/components/dashboard/TeamTable";
import { Donut } from "@/components/dashboard/charts";
import { Card, count, DayChart, duration, Empty, Skeleton, Tile } from "@/components/dashboard/parts";

const talk = (seconds) => (seconds ? duration(seconds * 1000) : "0m");

const COLUMNS = [
  { key: "calls", label: "Total calls", bar: true },
  { key: "outgoing", label: "Outgoing" },
  { key: "attended", label: "Attended", hint: "Outgoing calls the customer picked up" },
  { key: "notPicked", label: "Not picked", hint: "Outgoing calls the customer did not pick up" },
  { key: "received", label: "Received", hint: "Incoming calls that were answered" },
  { key: "missed", label: "Missed", tone: "red" },
  { key: "calledBack", label: "Call back done", hint: "Missed numbers called or talked to afterwards" },
  { key: "pendingBack", label: "Call back pending", hint: "Missed numbers not called yet", tone: "red" },
  { key: "talk", label: "Talk time", cell: (row) => <span className="text-slate-800">{talk(row.talk)}</span> },
];

const lastCall = (at) => (at ? new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "none yet");

export default function CallsTab({ data }) {
  const loading = !data;
  const total = data?.total ?? {};
  const period = data?.period.label ?? "";
  const statuses = [["Attended (outgoing)", total.attended], ["Not picked", total.notPicked], ["Received (incoming)", total.received], ["Missed", total.missed]];

  return (
    <div className="space-y-4 sm:space-y-5">
      {data?.notAdded > 0 && (
        <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {count(data.notAdded)} calls received from Runo are not counted here: the webhook secret did not match. Set RUNO_WEBHOOK_SECRET on the server and in the Runo URL.
        </div>
      )}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile loading={loading} icon={PhoneCall} label="Total calls" value={count(total.calls)} note={`Talk time ${talk(total.talk)}`} />
        <Tile loading={loading} icon={PhoneOutgoing} tone="green" label="Attended" value={count(total.attended)} note={`of ${count(total.outgoing)} outgoing`} />
        <Tile loading={loading} icon={PhoneOff} label="Not picked" value={count(total.notPicked)} note="Outgoing, no answer" />
        <Tile loading={loading} icon={PhoneIncoming} tone="green" label="Received" value={count(total.received)} note="Incoming, answered" />
        <Tile loading={loading} icon={PhoneMissed} tone={total.missed ? "red" : undefined} label="Missed calls" value={count(total.missed)} note={`${count(total.calledBack)} numbers called back`} />
        <Tile loading={loading} icon={PhoneForwarded} tone={total.pendingBack ? "amber" : undefined} label="To call back" value={count(total.pendingBack)} note="Missed and not called yet" />
      </div>

      <TeamTable
        title={data?.everyone === false ? "Your calls" : "Calls by person"}
        note={data ? `${period}. Last call from Runo: ${lastCall(data.lastCallAt)}` : ""}
        rows={data?.people ?? []}
        columns={COLUMNS}
        loading={loading}
        everyone={data?.everyone}
        empty="No calls in this period."
      />

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-3">
        <Card title="Call status" note={period}>
          {loading ? <Skeleton rows={4} /> : <Donut rows={statuses.map(([label, n]) => ({ label, count: n }))} what="calls" empty="No calls in this period." />}
        </Card>
        <Card title="Calls per day" note={data?.period.chartLabel}>
          {loading ? <Skeleton rows={5} /> : <DayChart rows={data.daily} what="calls" />}
        </Card>
        <Card title="Call back pending" note="Oldest first" aside={total.pendingBack > data?.pending.length ? `${data.pending.length} of ${count(total.pendingBack)}` : ""}>
          {loading ? <Skeleton rows={5} /> : !data.pending.length ? <Empty>No call back is pending.</Empty> : (
            <ul className="mt-3 max-h-96 divide-y divide-slate-100 overflow-y-auto border-t border-slate-100">
              {data.pending.map((call) => {
                const record = call.caseId || call.leadId;
                return (
                  <li key={call.id} className="flex items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-slate-900">{call.customer || call.phone}</span>
                      <span className="block truncate text-xs text-slate-500">
                        <a href={`tel:${call.phone}`} className="hover:text-brand-dark">{call.phone}</a>
                        {call.by && ` · ${call.by}`}{call.times > 1 && ` · missed ${call.times} times`}
                        {record && <> · <Link href={`${call.caseId ? "/case-timeline?case=" : "/call-tracker?q="}${encodeURIComponent(record)}`} className="hover:text-brand-dark">{record}</Link></>}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs"><DateCell value={call.at} /></span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
