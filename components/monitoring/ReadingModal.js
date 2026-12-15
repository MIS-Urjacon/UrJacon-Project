"use client";

import { useEffect, useState } from "react";
import Modal from "@/components/Modal";
import DropSelect from "@/components/Select";
import { Button, Pill } from "@/components/ui";
import { FormActions, Label } from "@/components/steps/shared";
import { READING_STATUS } from "@/lib/monitoringStatus";

const TONE = { Normal: "green", "Low generation": "amber", Offline: "red", Fault: "red" };
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

// Monitoring: the day-to-day readings of one case, and a form to add / correct a day.
export default function ReadingModal({ row, onClose, onSaved }) {
  const [readings, setReadings] = useState(null);
  const [form, setForm] = useState({ date: today(), generationKwh: "", status: "Normal", remark: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/monitoring?case=${encodeURIComponent(row.id)}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { readings: [] }))
      .then((j) => setReadings(j.readings ?? []))
      .catch(() => {});
    return () => controller.abort();
  }, [row.id, version]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const res = await fetch("/api/monitoring", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ caseId: row.id, ...form }) });
    const j = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setError(j.error ?? "Could not save the reading");
    setForm((f) => ({ ...f, generationKwh: "", status: "Normal", remark: "" }));
    setVersion((n) => n + 1);
    onSaved?.();
  }

  const summary = [["Inverter company", row.company], ["Inverter ID", row.inverterId], ["Installation rating (kW)", row.rating], ["BP SC Number", row.bpScNumber]];
  return (
    <Modal open onClose={onClose} title="Inverter monitoring" subtitle={`${row.customerName} · ${row.id}`} maxWidth="max-w-3xl">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 sm:grid-cols-4">
          {summary.map(([k, v]) => (
            <div key={k}>
              <div className="text-xs text-slate-400">{k}</div>
              <div className="mt-0.5 truncate text-sm font-semibold text-slate-800">{v || "-"}</div>
            </div>
          ))}
        </div>
        <form onSubmit={submit} className="space-y-4 rounded-xl border border-slate-200 p-4">
          <div className="text-sm font-medium text-slate-800">Add or correct a day&apos;s reading</div>
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block"><Label required>Date</Label><input type="date" className="field" max={today()} value={form.date} onChange={(e) => set("date", e.target.value)} required /></label>
            <label className="block"><Label>Generation (kWh)</Label><input type="number" min="0" step="0.01" className="field" value={form.generationKwh} onChange={(e) => set("generationKwh", e.target.value)} /></label>
            <label className="block"><Label required>Inverter status</Label>
              <DropSelect className="field" value={form.status} onChange={(e) => set("status", e.target.value)}>
                {READING_STATUS.map((s) => <option key={s} value={s}>{s}</option>)}
              </DropSelect>
            </label>
            <label className="block sm:col-span-3"><Label required={form.status !== "Normal"}>Remark</Label><textarea className="field min-h-[64px] py-2" value={form.remark} onChange={(e) => set("remark", e.target.value)} placeholder={form.status === "Normal" ? "Optional" : "What is wrong and what is the next action"} /></label>
          </div>
          <FormActions onCancel={onClose} saving={saving} error={error} submitLabel="Save reading" />
        </form>
        <div>
          <div className="mb-2 text-sm font-medium text-slate-800">Recent readings</div>
          <div className="max-h-64 overflow-auto rounded-xl border border-slate-200">
            <table className="w-full text-left text-[13px]">
              <thead className="sticky top-0 bg-slate-50 text-slate-500"><tr>{["Date", "Generation (kWh)", "Status", "Remark", "By"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody>
                {readings === null && <tr><td colSpan={5} className="px-3 py-4 text-slate-400">Loading...</td></tr>}
                {readings?.length === 0 && <tr><td colSpan={5} className="px-3 py-4 text-slate-400">No reading yet.</td></tr>}
                {readings?.map((r) => (
                  <tr key={r.date} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-mono text-[12.5px]">{r.date}</td>
                    <td className="px-3 py-2 tabular-nums">{r.generationKwh ?? "—"}</td>
                    <td className="px-3 py-2"><Pill color={TONE[r.status] ?? "gray"}>{r.status}</Pill></td>
                    <td className="max-w-[240px] truncate px-3 py-2" title={r.remark}>{r.remark || "—"}</td>
                    <td className="px-3 py-2">{r.recordedBy || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="flex justify-end"><Button type="button" variant="ghost" onClick={onClose}>Close</Button></div>
      </div>
    </Modal>
  );
}
