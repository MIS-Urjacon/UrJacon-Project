"use client";
import { useEffect, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Toast } from "@/components/ui";

// Settings > System Masters > Office: office code + address. Call Tracker "Visit required" picks one of these.
// Adding a code that already exists changes its address.
export default function OfficesPanel({ offices, onChange }) {
  const [code, setCode] = useState("");
  const [address, setAddress] = useState("");
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => { setErr(""); }, [code, address]);
  const notify = (message) => { setToast(message); setTimeout(() => setToast(""), 2400); };

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    const res = await fetch("/api/offices", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, address }) });
    const body = await res.json().catch(() => ({}));
    setSaving(false);
    if (!res.ok) return setErr(body.error ?? "Could not save");
    onChange(body);
    setCode("");
    setAddress("");
    notify("Office saved");
  }
  async function remove(officeCode) {
    if (!window.confirm(`Remove office ${officeCode}? Visits already recorded keep their office.`)) return;
    const res = await fetch(`/api/offices?code=${encodeURIComponent(officeCode)}`, { method: "DELETE" });
    if (res.ok) { onChange(await res.json()); notify("Office removed"); }
  }

  return (
    <div className="p-6">
      <h3 className="text-base font-semibold">Office</h3>
      <p className="mt-0.5 text-sm text-slate-500">Office code and address. Call Tracker shows these when a visit is required.</p>
      <form onSubmit={save} className="mt-4 grid max-w-2xl gap-3 sm:grid-cols-[160px_1fr_auto]">
        <input className="field" placeholder="Office code" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20} />
        <input className="field" placeholder="Office address" value={address} onChange={(e) => setAddress(e.target.value)} maxLength={300} />
        <Button type="submit" disabled={saving}><Plus size={16} /> {offices.some((o) => o.code === code.trim()) ? "Update" : "Add"}</Button>
      </form>
      {err && <div className="mt-2 text-sm font-medium text-rose-600">{err}</div>}
      <ul className="mt-5 max-w-2xl divide-y divide-slate-100 rounded-xl border border-slate-200">
        {offices.length === 0 && <li className="px-4 py-8 text-center text-sm text-slate-400">Nothing added yet</li>}
        {offices.map((office) => (
          <li key={office.code} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
            <div className="min-w-0"><div className="font-mono font-semibold text-slate-800">{office.code}</div><div className="truncate text-slate-500" title={office.address}>{office.address}</div></div>
            <div className="flex shrink-0 gap-1">
              <button onClick={() => { setCode(office.code); setAddress(office.address); }} aria-label={`Edit ${office.code}`} className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"><Pencil size={15} /></button>
              <button onClick={() => remove(office.code)} aria-label={`Remove ${office.code}`} className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={15} /></button>
            </div>
          </li>
        ))}
      </ul>
      <Toast message={toast} />
    </div>
  );
}
