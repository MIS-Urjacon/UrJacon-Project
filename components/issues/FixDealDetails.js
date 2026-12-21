"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { Label } from "@/components/steps/shared";

// Issues & Problems > Update popup of a "Fix deal" issue: correct the customer's name, mobile, village, address or BP SC Number on the case
// (POST /api/issue-tracker/[id]/fix-details). The case does not move; its state, payment mode and price are not editable here because
// they decide the case's path. The old name is kept in the case's earlier names. The issue is then closed with Mark resolved.
const FIELDS = [
  ["customerName", "Customer Name", "sm:col-span-2"], ["mobile", "Mobile Number", ""], ["bpScNumber", "BP SC Number", ""],
  ["village", "Village", ""], ["address", "Address", ""],
];

export default function FixDealDetails({ row }) {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/issue-tracker/${row.id}/fix-details`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => { setSaved(j.details); setForm(j.details); })
      .catch((e) => { if (e?.name !== "AbortError") setError("The deal details could not be loaded."); });
    return () => controller.abort();
  }, [row.id]);

  const dirty = form && saved && FIELDS.some(([k]) => form[k] !== saved[k]);

  async function save() {
    setError(""); setDone(""); setSaving(true);
    const res = await fetch(`/api/issue-tracker/${row.id}/fix-details`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(j.error ?? `Could not save (error ${res.status})`);
    setSaved({ ...saved, ...j.details });
    setForm({ ...saved, ...j.details });
    setDone("Deal details saved. Now mark the issue resolved.");
  }

  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div className="text-sm font-semibold text-slate-700">Fix deal details</div>
        <div className="text-xs text-slate-400">Correct a wrong name, number or address. The case does not move.</div>
      </div>
      <div className="p-4">
        {!form && !error && <div className="skeleton h-24 w-full" />}
        {form && (
          <div className="grid gap-3 sm:grid-cols-2">
            {FIELDS.map(([key, label, span]) => (
              <label key={key} className={`block ${span}`}>
                <Label>{label}</Label>
                <input className={`field ${key === "bpScNumber" ? "font-mono" : ""}`} value={form[key] ?? ""} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} />
              </label>
            ))}
          </div>
        )}
        {form && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button type="button" onClick={save} disabled={saving || !dirty}>{saving ? "Saving..." : "Save details"}</Button>
            {error && <span className="text-sm text-rose-600">{error}</span>}
            {done && <span className="text-sm font-medium text-emerald-700">{done}</span>}
          </div>
        )}
        {!form && error && <span className="text-sm text-rose-600">{error}</span>}
      </div>
    </section>
  );
}
