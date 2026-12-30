"use client";
import { useState } from "react";
import Link from "next/link";
import { Clock, Mail, MessageCircle, MessagesSquare, Reply, UserPlus } from "lucide-react";
import { Donut } from "@/components/dashboard/charts";
import { Card, count, DayChart, Empty, Skeleton, Tile } from "@/components/dashboard/parts";

const when = (at) => (at ? new Date(at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—");

// A short list of customers; each opens their chat on the ChatApp page.
function Customers({ rows, empty }) {
  const [all, setAll] = useState(false);
  if (!rows.length) return <Empty>{empty}</Empty>;
  return (
    <div className="pb-2 pt-2">
      {(all ? rows : rows.slice(0, 8)).map((r) => (
        <Link key={`${r.id}-${r.record}`} href={`/chatapp?chat=${encodeURIComponent(r.phone)}`} className="flex items-center justify-between gap-3 px-4 py-2 hover:bg-slate-50 sm:px-5">
          <span className="min-w-0">
            <span className="block truncate text-sm text-slate-800">{r.name || `+${r.phone}`}</span>
            <span className="block font-mono text-[11px] text-slate-500">{[r.record || "New number", `+${r.phone}`].join(" · ")}</span>
          </span>
          <span className="shrink-0 text-xs text-slate-500">{when(r.at)}</span>
        </Link>
      ))}
      {rows.length > 8 && <button type="button" onClick={() => setAll(!all)} className="px-4 py-2 text-xs font-medium text-brand-dark sm:px-5">{all ? "Show less" : `Show ${rows.length}`}</button>}
    </div>
  );
}

export default function ChatTab({ data }) {
  const loading = !data;
  const total = data?.total ?? {};
  const period = data?.period.label ?? "";
  return (
    <div className="space-y-4 sm:space-y-5">
      {data?.partial && <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">There are more chats than could be read at once: the numbers cover the newest 1,000 chats.</div>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Tile loading={loading} icon={MessagesSquare} label="Active chats" value={count(total.chats)} note={period} />
        <Tile loading={loading} icon={MessageCircle} tone="green" label="Customers wrote" value={count(total.wrote)} note={`${count(total.newNumbers)} new numbers`} />
        <Tile loading={loading} icon={Clock} tone={total.waiting ? "amber" : undefined} label="Waiting for reply" value={count(total.waiting)} note="Last message is theirs" />
        <Tile loading={loading} icon={Mail} label="Unread messages" value={count(total.unread)} note="In these chats" />
        <Tile loading={loading} icon={Reply} tone="green" label="Replied to system" value={count(total.replied)} note={`of ${count(total.messaged)} messaged`} />
        <Tile loading={loading} icon={UserPlus} label="Leads added" value={count(total.leadsAdded)} note="Lead source WhatsApp" />
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-3">
        <Card title="Who wrote" note={period}>
          {loading ? <Skeleton rows={4} /> : <Donut rows={data.kinds} what="chats" empty="No customer wrote in this period." />}
        </Card>
        <Card title="Chats by day" note={data ? `${data.period.chartLabel}: day of the customer's latest message` : ""} className="lg:col-span-2">
          {loading ? <Skeleton rows={4} /> : <DayChart rows={data.days} what="chats" />}
        </Card>
      </div>

      <div className="grid items-start gap-4 sm:gap-5 lg:grid-cols-2">
        <Card title="Waiting for our reply" note="Newest first">
          {loading ? <Skeleton /> : <Customers rows={data.waiting} empty="Nobody is waiting." />}
        </Card>
        <Card title="Replied after a system message" note="We sent from the system, then they wrote on the ChatApp number">
          {loading ? <Skeleton /> : <Customers rows={data.replied} empty="No reply in this period." />}
        </Card>
      </div>
    </div>
  );
}
