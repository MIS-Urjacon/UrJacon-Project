"use client";

import { useState } from "react";
import Modal from "@/components/Modal";
import DropSelect from "@/components/Select";
import { FormActions, Label } from "@/components/steps/shared";
import { dayText, postIms } from "@/components/ims/shared";

// A dispatched material IMS could not minus by itself: choose which stock item it is (and how much, when the quantity cannot be read).
export default function MatchModal({ line, items, onClose, onSaved }) {
  const askQty = line.status === "qty";
  const [itemId, setItemId] = useState(line.itemId ? String(line.itemId) : "");
  const [qty, setQty] = useState("");
  // The same inverter name can be another brand in the next case, so it is not remembered unless the user says so.
  const [always, setAlways] = useState(!askQty && !/inverter/i.test(line.name));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const chosen = items.find((i) => String(i.id) === itemId);
  const unit = chosen?.unit ?? "";
  const tooEarly = chosen && line.date < chosen.startDate;

  async function send(extra) {
    setError("");
    setSaving(true);
    const r = await postIms({ action: "match", caseId: line.caseId, name: line.name, always, ...extra });
    setSaving(false);
    if (r.error) return setError(r.error);
    onSaved(extra.ignore ? "Marked as not a stock item" : "Stock updated");
  }

  return (
    <Modal open onClose={onClose} title={askQty ? "Enter the quantity" : "Choose the stock item"} subtitle={`${line.customerName} · ${line.caseId}`} maxWidth="max-w-xl">
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); send({ itemId, qty }); }}>
        <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
          <div className="text-xs text-slate-500">Written in Dispatch</div>
          <div className="mt-0.5 font-medium">{line.name}{line.written && ` — ${line.written}`}</div>
        </div>
        <label className="block"><Label required>Stock item</Label>
          <DropSelect className="field" variant="dropdown" required value={itemId} onChange={(e) => setItemId(e.target.value)}>
            <option value="">Select</option>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </DropSelect>
          <span className={`mt-1 block text-xs ${tooEarly ? "text-amber-700" : "text-slate-500"}`}>{tooEarly ? `This item counts dispatches from ${dayText(chosen.startDate)}. This one is from ${dayText(line.date)}, so it will not be minused.` : "Not in the list? Add it first with Add item."}</span>
        </label>
        <label className="block"><Label required={askQty}>Quantity to minus{unit && ` (${unit})`}</Label><input type="number" min="0" step="0.01" className="field" required={askQty} value={qty} onChange={(e) => setQty(e.target.value)} placeholder={askQty ? "" : `As written: ${line.written || "none"}`} /></label>
        <label className="flex cursor-pointer items-start gap-2 text-sm text-slate-700">
          <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--color-brand)]" checked={always} onChange={(e) => setAlways(e.target.checked)} />
          Do the same for every dispatch with this name
        </label>
        <FormActions onCancel={onClose} saving={saving} error={error} submitLabel="Minus from stock"
          left={<button type="button" disabled={saving} className="mr-auto text-sm font-medium text-slate-500 hover:text-slate-800 hover:underline" onClick={() => send({ ignore: true })}>Not a stock item</button>} />
      </form>
    </Modal>
  );
}
