"use client";
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";
import { Pill } from "@/components/ui";

// WhatsApp tab of the customer popup: which messages went to this customer (GET /api/whatsapp-messages).
const STATUS = {
  sent: ["green", "Sent"], failed: ["red", "Failed"], skipped: ["amber", "Not sent"], dry_run: ["gray", "Test only, not sent"], manual: ["blue", "Opened by hand"],
};
const fmt = (iso) => (iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "");

export default function WhatsAppLog({ caseId = "", leadId = "" }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/whatsapp-messages?${caseId ? `case=${encodeURIComponent(caseId)}` : `lead=${encodeURIComponent(leadId)}`}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not load the messages (error ${r.status})`);
        setData(j);
      })
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [caseId, leadId]);

  if (error) return <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>;
  if (!data) return <div className="py-12 text-center text-sm text-slate-400">Loading...</div>;

  const sent = data.messages.filter((m) => m.status === "sent" && m.to === "Customer").length;

  return (
    <div className="space-y-3">
      <div className={`rounded-lg px-3 py-2 text-sm font-medium ${sent ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-700"}`}>
        {sent ? `${sent} WhatsApp message${sent > 1 ? "s" : ""} sent to this customer.` : "No WhatsApp message has been sent to this customer by the system."}
      </div>
      {data.note && <p className="text-sm text-slate-500">{data.note}</p>}
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 empty:hidden">
        {data.messages.map((m, i) => (
          <li key={i} className="flex items-start gap-3 px-4 py-3">
            <MessageCircle size={18} className="mt-0.5 shrink-0 text-slate-400" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-slate-800">{m.title}</span>
                <Pill color={STATUS[m.status]?.[0] ?? "gray"}>{STATUS[m.status]?.[1] ?? m.status}</Pill>
              </div>
              <div className="mt-0.5 text-xs text-slate-500">
                {[fmt(m.at), `To: ${m.to}${m.mobile ? ` (${m.mobile})` : ""}`, m.by ? `By ${m.by}` : ""].filter(Boolean).join(" · ")}
              </div>
              {m.values.length > 0 && <div className="mt-1 break-words text-xs text-slate-600">{m.values.join(" · ")}</div>}
              {m.reason && m.status !== "sent" && <div className="mt-1 break-words text-xs text-rose-600">{m.reason}</div>}
            </div>
          </li>
        ))}
      </ul>
      {sent > 0 && <p className="text-xs text-slate-400">&quot;Sent&quot; means WhatsApp accepted the message. Delivered or read status is not tracked.</p>}
    </div>
  );
}
