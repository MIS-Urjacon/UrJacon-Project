"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import DropSelect from "@/components/Select";
import { FormActions, Label } from "@/components/steps/shared";
import { STOCK_CATEGORIES, STOCK_UNITS } from "@/lib/imsRules";
import { dayText, num, postIms, todayIst } from "@/components/ims/shared";

const KIND = { opening: "Opening stock", purchase: "Purchase", return: "Return", out: "Other out", dispatch: "Dispatch" };

// Add an item, or open one: its details and its register (every purchase, dispatch ... newest first).
export default function ItemModal({ item, onClose, onSaved }) {
  const [form, setForm] = useState(() => ({ name: item?.name ?? "", category: item?.category ?? "", unit: item?.unit ?? "", minQty: item?.minQty ? String(item.minQty) : "", startDate: item?.startDate ?? todayIst() }));
  const [history, setHistory] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirm, setConfirm] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    if (!item) return;
    const controller = new AbortController();
    fetch(`/api/ims?item=${item.id}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((j) => setHistory(j.history ?? []))
      .catch((e) => { if (e.name !== "AbortError") setHistory("error"); });
    return () => controller.abort();
  }, [item]);

  async function send(body, message) {
    setError("");
    setSaving(true);
    const r = await postIms(body);
    setSaving(false);
    if (r.error) return setError(r.error);
    onSaved(message);
  }

  return (
    <Modal open onClose={onClose} title={item ? item.name : "Add item"} subtitle={item ? `In stock: ${num(item.inStock)} ${item.unit}` : undefined} maxWidth="max-w-3xl">
      <div className="space-y-6">
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); send({ action: "item", id: item?.id, ...form }, item ? "Item updated" : "Item added"); }}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2"><Label required>Item name</Label><input className="field" required maxLength={120} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Solar panel 545 Wp Tata Power Solar" /></label>
            <label className="block"><Label required>Category</Label>
              <DropSelect className="field" required value={form.category} onChange={(e) => set("category", e.target.value)}>
                <option value="">Select</option>{STOCK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </DropSelect>
            </label>
            <label className="block"><Label required>Unit</Label>
              <DropSelect className="field" required value={form.unit} onChange={(e) => set("unit", e.target.value)}>
                <option value="">Select</option>{STOCK_UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
              </DropSelect>
            </label>
            <label className="block"><Label>Low stock limit</Label><input type="number" min="0" step="0.01" className="field" value={form.minQty} onChange={(e) => set("minQty", e.target.value)} placeholder="0" /></label>
            <label className="block"><Label required>Minus dispatches from</Label><input type="date" className="field" required max={todayIst()} value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
              <span className="mt-1 block text-xs text-slate-500">The day the opening stock was counted.</span></label>
          </div>
          <FormActions onCancel={onClose} saving={saving} error={error} submitLabel={item ? "Save item" : "Add item"}
            left={item && history?.length === 0 ? (
              <button type="button" disabled={saving} className="mr-auto text-sm font-medium text-rose-600 hover:underline" onClick={() => (confirm ? send({ action: "remove-item", id: item.id }, "Item removed") : setConfirm(true))}>
                {confirm ? "Click again to remove" : "Remove item"}
              </button>
            ) : null} />
        </form>
        {item && (
          <div>
            <div className="mb-2 text-sm font-medium text-slate-800">Register</div>
            <div className="max-h-72 overflow-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-[13px]">
                <thead className="sticky top-0 bg-slate-50 text-slate-500"><tr>{["Date", "Type", "Quantity", "Details", "By"].map((h) => <th key={h} className={`whitespace-nowrap px-3 py-2 font-medium ${h === "Quantity" ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
                <tbody>
                  {(history === null || history === "error" || history.length === 0) && (
                    <tr><td colSpan={5} className="px-3 py-4 text-slate-500">{history === null ? "Loading..." : history === "error" ? "Could not load the register." : "No entry yet."}</td></tr>
                  )}
                  {Array.isArray(history) && history.map((h) => {
                    const details = h.kind === "dispatch" ? `${h.customerName} · ${h.caseId}` : [h.supplier, h.billNo && `Bill ${h.billNo}`, h.rate != null && `₹${num(h.rate)} each`, h.remark].filter(Boolean).join(" · ");
                    return (
                      <tr key={h.id} className={`border-t border-slate-100 ${h.cancelledAt ? "text-slate-400 line-through" : "text-slate-700"}`}>
                        <td className="whitespace-nowrap px-3 py-2 tabular-nums">{dayText(h.date)}</td>
                        <td className="whitespace-nowrap px-3 py-2">{KIND[h.kind]}</td>
                        <td className={`whitespace-nowrap px-3 py-2 text-right tabular-nums ${h.cancelledAt ? "" : h.sign < 0 ? "text-rose-600" : "text-emerald-700"}`}>{h.sign < 0 ? "−" : "+"}{num(h.qty)}</td>
                        <td className="max-w-[260px] truncate px-3 py-2" title={details}>{details || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-2">{h.by || "—"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}
