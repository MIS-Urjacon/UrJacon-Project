"use client";

import { useState } from "react";
import { Database, UserPlus } from "lucide-react";
import ConsumerImport from "@/components/leads/ConsumerImport";
import LeadImport from "@/components/leads/LeadImport";

const OPTIONS = [
  {
    key: "leads",
    icon: UserPlus,
    title: "Lead import",
    text: "Adds new leads to the Leads page (Open tab). Use this to bring in a list of customers.",
    creates: "Creates leads",
  },
  {
    key: "suggestions",
    icon: Database,
    title: "BP SC Number suggestions",
    text: "DISCOM consumer data (SCNO, name, mobile, village). It only fills the BP SC Number suggestions of Add lead / Update lead.",
    creates: "Creates no lead",
  },
];

// Leads page > Import: one popup, two different imports. Both stay mounted (the one not shown is only hidden), so an import that
// is running keeps going when the other option is looked at.
export default function ImportDialog({ onClose, onDone }) {
  const [mode, setMode] = useState("leads");
  return (
    <div className="space-y-5">
      <div role="radiogroup" aria-label="What are you importing?" className="grid gap-3 sm:grid-cols-2">
        {OPTIONS.map((o) => {
          const Icon = o.icon;
          const on = mode === o.key;
          return (
            <label key={o.key} className={`flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 ${on ? "border-brand bg-brand-50" : "border-slate-200 hover:border-slate-300"}`}>
              <input type="radio" name="import-mode" className="sr-only" checked={on} onChange={() => setMode(o.key)} />
              <Icon size={20} className={`mt-0.5 shrink-0 ${on ? "text-brand-dark" : "text-slate-400"}`} />
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-sm font-semibold ${on ? "text-brand-dark" : "text-slate-800"}`}>{o.title}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${o.key === "leads" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{o.creates}</span>
                </div>
                <div className="mt-0.5 text-xs text-slate-500">{o.text}</div>
              </div>
            </label>
          );
        })}
      </div>
      <div className={mode === "leads" ? "" : "hidden"}><LeadImport onClose={onClose} onDone={onDone} /></div>
      <div className={mode === "suggestions" ? "" : "hidden"}><ConsumerImport onClose={onClose} /></div>
    </div>
  );
}
