"use client";
import { Fragment, useEffect, useState } from "react";
import { Plus, Trash2, Upload } from "lucide-react";
import { Button, Toast } from "@/components/ui";
import Modal from "@/components/Modal";
import MastersImport from "@/components/settings/MastersImport";
import { MASTER_TYPES } from "@/lib/masterTypes";
import OfficesPanel from "@/components/settings/OfficesPanel";

export default function MastersTab() {
  const [masters, setMasters] = useState({});
  const [type, setType] = useState(MASTER_TYPES[0].key);
  const [value, setValue] = useState("");
  const [err, setErr] = useState("");
  const [toast, setToast] = useState("");
  const [offices, setOffices] = useState([]); // the Office master (code + address) has its own panel
  const [importOpen, setImportOpen] = useState(false);

  async function load() {
    setMasters(await (await fetch("/api/masters", { cache: "no-store" })).json());
    fetch("/api/offices", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).then(setOffices).catch(() => {});
  }
  useEffect(() => {
    load();
  }, []);

  function notify(msg) {
    setToast(msg);
    setTimeout(() => setToast(""), 2400);
  }

  async function add(e) {
    e.preventDefault();
    setErr("");
    const res = await fetch("/api/masters", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type, name: value }),
    });
    if (!res.ok) return setErr((await res.json()).error);
    setMasters(await res.json());
    setValue("");
    notify("Added");
  }

  async function remove(name) {
    const res = await fetch(`/api/masters?type=${type}&name=${encodeURIComponent(name)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMasters(await res.json());
      notify("Removed");
    }
  }

  const current = MASTER_TYPES.find((t) => t.key === type);
  const items = masters[type] ?? [];

  return (
    <div className="grid border-t border-slate-100 md:grid-cols-[240px_1fr]">
      <div className="max-h-[70vh] overflow-y-auto border-b border-slate-100 p-3 md:border-b-0 md:border-r">
        <button onClick={() => setImportOpen(true)} className="mb-2 flex w-full items-center justify-center gap-2 rounded-lg border border-brand px-3 py-2 text-sm font-semibold text-brand-dark transition hover:bg-brand-50"><Upload size={15} /> Import</button>
        {MASTER_TYPES.map((t, i) => (
          <Fragment key={t.key}>
          {t.group && t.group !== MASTER_TYPES[i - 1]?.group && (
            <div className="px-3 pb-1.5 pt-4 text-[11px] font-semibold tracking-[0.12em] text-slate-400">{t.group}</div>
          )}
          <button
            onClick={() => {
              setType(t.key);
              setErr("");
              setValue("");
            }}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${
              type === t.key
                ? "bg-brand-50 font-semibold text-brand-dark"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t.label}
            <span className={`rounded-full px-2 py-0.5 text-xs ${type === t.key ? "bg-white text-brand-dark" : "bg-slate-100 text-slate-500"}`}>
              {(masters[t.key] ?? []).length}
            </span>
          </button>
          </Fragment>
        ))}
        <div className="px-3 pb-1.5 pt-4 text-[11px] font-semibold tracking-[0.12em] text-slate-400">CALL TRACKER</div>
        <button
          onClick={() => { setType("office"); setErr(""); setValue(""); }}
          className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition ${type === "office" ? "bg-brand-50 font-semibold text-brand-dark" : "text-slate-600 hover:bg-slate-50"}`}
        >
          Office
          <span className={`rounded-full px-2 py-0.5 text-xs ${type === "office" ? "bg-white text-brand-dark" : "bg-slate-100 text-slate-500"}`}>{offices.length}</span>
        </button>
      </div>

      {type === "office" ? <OfficesPanel offices={offices} onChange={setOffices} /> : <div className="p-6">
        <h3 className="text-base font-semibold">{current.label}</h3>
        <p className="mt-0.5 text-sm text-slate-500">
          Values for {current.label.toLowerCase()}. Add or remove them here.
        </p>

        <form onSubmit={add} className="mt-4 flex max-w-lg gap-3">
          <input
            className="field"
            placeholder={`Add ${current.label.toLowerCase()}`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
          />
          <Button type="submit">
            <Plus size={16} /> Add
          </Button>
        </form>
        {err && <div className="mt-2 text-sm font-medium text-rose-600">{err}</div>}

        <ul className="mt-5 max-w-lg divide-y divide-slate-100 rounded-xl border border-slate-200">
          {items.length === 0 && (
            <li className="px-4 py-8 text-center text-sm text-slate-400">Nothing added yet</li>
          )}
          {items.map((name) => (
            <li key={name} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="font-medium text-slate-700">{name}</span>
              <button
                onClick={() => remove(name)}
                aria-label={`Remove ${name}`}
                className="rounded-md p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      </div>}

      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import masters" subtitle="One template for every master: fill the columns you need" maxWidth="max-w-xl">
        {importOpen && <MastersImport onClose={() => setImportOpen(false)} onDone={() => { load(); notify("Masters imported"); }} />}
      </Modal>
      <Toast message={toast} />
    </div>
  );
}
