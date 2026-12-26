"use client";

// Journey tab of a lead that is not a case yet: what happened, newest first (from the lead's own data).
const fmt = (iso) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export default function LeadJourney({ lead }) {
  const events = [
    { at: lead.timestamp, title: "Lead created", by: lead.createdBy || lead.agent, detail: lead.source ? `Source: ${lead.source}` : "" },
    ...(lead.followUps ?? []).map((f) => ({
      at: f.at, title: [f.type, f.outcome].filter(Boolean).join(" · ") || "Follow-up", by: f.by,
      detail: [f.visitBy ? `Visit by ${f.visitBy}` : "", f.officeCode ? `Office ${f.officeCode}` : "", f.nextFollowUp ? `Next: ${fmt(f.nextFollowUp)}` : "", f.remark].filter(Boolean).join(" · "),
    })),
    ...(lead.quotationSentAt ? [{ at: lead.quotationSentAt, title: "Quotation sent", by: "", detail: "" }] : []),
    ...(lead.status === "lost" ? [{ at: lead.updatedAt, title: "Marked as lost", by: lead.updatedBy, detail: lead.lostReason }] : []),
  ].filter((e) => e.at).sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <ol className="ml-2 space-y-5 border-l-2 border-dotted border-slate-200 pl-5">
      {events.map((e, i) => (
        <li key={i} className="relative">
          <span aria-hidden className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-brand bg-white" />
          <div className="text-sm font-semibold text-slate-800">{e.title}</div>
          <div className="text-xs text-slate-500">{fmt(e.at)}{e.by ? ` · ${e.by}` : ""}</div>
          {e.detail && <div className="mt-0.5 break-words text-xs text-slate-600">{e.detail}</div>}
        </li>
      ))}
    </ol>
  );
}
