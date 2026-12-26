"use client";
import Link from "next/link";
import { AlarmClock, FileCheck2, PhoneCall, ThumbsDown, UserPlus, UsersRound } from "lucide-react";
import { DateCell } from "@/components/ui";
import TeamTable from "@/components/dashboard/TeamTable";
import { Donut, withOther } from "@/components/dashboard/charts";
import { BarList, Card, count, DayChart, Empty, Skeleton, Tile } from "@/components/dashboard/parts";

const COLUMNS = [
  { key: "pending", label: "Pending now", hint: "Open leads still to be worked on (a lead worked on today, or with a later follow-up, is not counted)", bar: true },
  { key: "due", label: "Follow-ups due", hint: "Call back / visit whose date has come", tone: "red" },
  { key: "contacts", label: "Calls & visits", hint: "Lead Tracker entries in the chosen period" },
  { key: "documents", label: "Document given", hint: "Leads that became a deal" },
  { key: "callBack", label: "Call back later" },
  { key: "visit", label: "Visit required" },
  { key: "notInterested", label: "Not interested" },
  { key: "quotations", label: "Quotations sent" },
  { key: "lateFollowUps", label: "Late follow-ups", hint: "Follow-ups done after the day that was promised", tone: "red" },
];

const PLACES = [
  ["new", "Not called yet", "/call-tracker"],
  ["Call back later", "Call back later", "/call-back"],
  ["Visit required", "Visit required", "/visit-required"],
  ["other", "In discussion", "/call-tracker"],
];
const PLACE_PAGE = { "Call back later": "/call-back", "Visit required": "/visit-required" };
const TEMPERATURES = ["Interested", "Follow up Required", "Not Interested"];
const sentence = (text) => text.charAt(0).toUpperCase() + text.slice(1);

export default function LeadsTab({ data, summary }) {
  const loading = !data;
  const total = data?.total ?? {};
  const period = data?.period.label ?? "";
  const share = total.contacts ? Math.round((total.documents / total.contacts) * 100) : 0;
  const responses = [["Document given", total.documents], ["Call back later", total.callBack], ["Visit required", total.visit], ["Not interested", total.notInterested]];
  const temperature = data ? [...TEMPERATURES, ...Object.keys(data.temperature).filter((key) => !TEMPERATURES.includes(key))].map((label) => ({ label, count: data.temperature[label] ?? 0 })) : [];

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile loading={loading} icon={UsersRound} label="Open leads" value={count(total.open)} note={`${count(data?.places.new)} not called yet`} href="/leads" />
        <Tile loading={loading} icon={AlarmClock} tone={total.due ? "red" : undefined} label="Follow-ups due" value={count(total.due)} note="Call back or visit date has come" href="/call-back" />
        <Tile loading={loading} icon={UserPlus} label="New leads" value={count(total.added)} note={sentence(period.toLowerCase())} />
        <Tile loading={loading} icon={PhoneCall} label="Calls & visits" value={count(total.contacts)} note={sentence(period.toLowerCase())} />
        <Tile loading={loading} icon={FileCheck2} tone="green" label="Document given" value={count(total.documents)} note={total.contacts ? `${share}% of calls & visits became a deal` : "No calls in this period"} />
        <Tile loading={loading} icon={ThumbsDown} label="Not interested" value={count(total.notInterested)} note={summary ? `${count(summary.counts.convertedLeads)} leads became deals till now` : ""} />
      </div>

      <TeamTable
        title={data?.everyone === false ? "Your leads" : "Team work"}
        note={data ? `Pending and follow-ups due are as of now. The rest is ${period.toLowerCase()}.` : ""}
        rows={data?.people ?? []}
        columns={COLUMNS}
        loading={loading}
        everyone={data?.everyone}
      />

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <Card title="Calls and visits per day" note={data?.period.chartLabel}>
          {loading ? <Skeleton rows={5} /> : <DayChart rows={data.daily.map((row) => ({ day: row.day, count: row.contacts }))} what="calls & visits" />}
        </Card>
        <Card title="New leads per day" note={data?.period.chartLabel}>
          {loading ? <Skeleton rows={5} /> : <DayChart line rows={data.daily.map((row) => ({ day: row.day, count: row.added }))} what="new leads" />}
        </Card>
      </div>

      <div className="grid gap-4 sm:gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card title="What customers said" note={period}>
          {loading ? <Skeleton rows={4} /> : <Donut rows={responses.map(([label, n]) => ({ label, count: n }))} what="responses" empty="No calls or visits in this period." />}
        </Card>
        <Card title="Where new leads came from" note={period}>
          {loading ? <Skeleton rows={4} /> : <Donut rows={withOther(data.sources)} what="new leads" empty="No new leads in this period." />}
        </Card>
        <Card title="Open leads by temperature" note="As of now">
          {loading ? <Skeleton rows={3} /> : <Donut rows={temperature} what="open leads" empty="No open leads." />}
        </Card>
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2 xl:grid-cols-3">
        <Card title="Open leads by stage" note="As of now">
          {loading ? <Skeleton rows={4} /> : <BarList rows={PLACES.map(([key, label, href]) => ({ label, href, count: data.places[key] ?? 0 }))} />}
        </Card>
        <Card title="Why customers said no" note={`${period}, in the words the team typed`}>
          {loading ? <Skeleton rows={4} /> : <BarList rows={data.reasons.map((row) => ({ ...row, label: sentence(row.label) }))} empty="No lost lead in this period." />}
        </Card>
        <Card title="Follow-ups due" note="Oldest first" aside={total.due > data?.dueLeads.length ? `${data.dueLeads.length} of ${count(total.due)}` : ""}>
          {loading ? <Skeleton rows={5} /> : !data.dueLeads.length ? <Empty>No follow-up is due.</Empty> : (
            <ul className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
              {data.dueLeads.map((lead) => (
                <li key={lead.id}>
                  <Link href={`${PLACE_PAGE[lead.outcome] ?? "/call-tracker"}?q=${encodeURIComponent(lead.id)}`} className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-slate-50 sm:px-5">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-medium text-slate-900">{lead.customer || lead.id}</span>
                      <span className="block truncate text-xs text-slate-500">{lead.outcome}{lead.people && ` · ${lead.people}`}</span>
                    </span>
                    <span className="shrink-0 text-xs"><DateCell value={lead.dueAt} /></span>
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
