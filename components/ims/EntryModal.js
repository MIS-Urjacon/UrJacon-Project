"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import Modal from "@/components/Modal";
import DropSelect from "@/components/Select";
import { FormActions, Label } from "@/components/steps/shared";
import { ENTRY_KINDS } from "@/lib/imsRules";
import { postIms, todayIst } from "@/components/ims/shared";

const row = (itemId = "") => ({ key: Math.random(), itemId: String(itemId), qty: "", rate: "" });

// Stock entry: a purchase bill with one or more items, the opening count, a return, or stock that went out without a dispatch.
export default function EntryModal({ items, kind: startKind = "purchase", itemId, onClose, onSaved }) {
  const [form, setForm] = useState({ kind: startKind, date: todayIst(), supplier: "", billNo: "", remark: "" });
  const [lines, setLines] = useState(() => [row(itemId)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const setLine = (key, patch) => setLines((list) => list.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  const purchase = form.kind === "purchase";
  const unitOf = (id) => items.find((i) => String(i.id) === id)?.unit ?? "";

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const r = await postIms({ action: "entries", ...form, ...(purchase ? {} : { supplier: "", billNo: "" }), lines: lines.map(({ itemId: id, qty, rate }) => ({ itemId: id, qty, rate: purchase ? rate : "" })) });
    setSaving(false);
    if (r.error) return setError(r.error);
    onSaved(`${ENTRY_KINDS[form.kind]} saved`);
  }

  return (
    <Modal open onClose={onClose} title="Add stock entry" maxWidth="max-w-3xl">
      <form onSubmit={submit} className="space-y-5">
        <label className="block"><Label required>Type</Label>
          <DropSelect required value={form.kind} onChange={(e) => set("kind", e.target.value)}>
            {Object.entries(ENTRY_KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </DropSelect>
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block"><Label required>Date</Label><input type="date" className="field" required max={todayIst()} value={form.date} onChange={(e) => set("date", e.target.value)} /></label>
          {purchase && <label className="block"><Label required>Supplier</Label><input className="field" required maxLength={120} value={form.supplier} onChange={(e) => set("supplier", e.target.value)} /></label>}
          {purchase && <label className="block"><Label>Bill No.</Label><input className="field" maxLength={60} value={form.billNo} onChange={(e) => set("billNo", e.target.value)} /></label>}
        </div>
        <div className="space-y-3">
          {lines.map((l, i) => (
            <div key={l.key} className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-3 sm:flex-nowrap">
              <label className="block w-full min-w-0 sm:flex-1"><Label required>Item</Label>
                <DropSelect className="field" variant="dropdown" required value={l.itemId} onChange={(e) => setLine(l.key, { itemId: e.target.value })}>
                  <option value="">Select</option>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </DropSelect>
              </label>
              <label className="block w-32"><Label required>Quantity{unitOf(l.itemId) && ` (${unitOf(l.itemId)})`}</Label><input type="number" min="0.01" step="0.01" className="field" required value={l.qty} onChange={(e) => setLine(l.key, { qty: e.target.value })} /></label>
              {purchase && <label className="block w-32"><Label>Rate ₹</Label><input type="number" min="0" step="0.01" className="field" value={l.rate} onChange={(e) => setLine(l.key, { rate: e.target.value })} /></label>}
              <button type="button" aria-label={`Remove row ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((list) => list.filter((x) => x.key !== l.key))} className="flex h-10 w-8 items-center justify-center text-slate-400 hover:text-rose-600 disabled:opacity-30"><X size={16} /></button>
            </div>
          ))}
          <button type="button" onClick={() => setLines((list) => [...list, row()])} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-dark hover:underline"><Plus size={15} /> Add another item</button>
        </div>
        <label className="block"><Label required={form.kind === "out"}>Remark</Label><textarea className="field min-h-[64px] py-2" required={form.kind === "out"} maxLength={500} value={form.remark} onChange={(e) => set("remark", e.target.value)} placeholder={form.kind === "out" ? "Damaged, given to another site..." : "Optional"} /></label>
        <FormActions onCancel={onClose} saving={saving} error={error} submitLabel="Save entry" />
      </form>
    </Modal>
  );
}
