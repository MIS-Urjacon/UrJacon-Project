"use client";
import { useEffect, useMemo, useState } from "react";
import { Clock3, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { Button, Toast } from "@/components/ui";
import TatRuleModal from "@/components/settings/TatRuleModal";
import { TAT_KINDS, tatKind } from "@/lib/tat";

const th = "whitespace-nowrap border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold text-slate-500";
const td = "border-t border-slate-100 px-5 py-3 align-middle";
const toTime = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
const fromTime = (text) => { const [h, m] = String(text).split(":").map(Number); return Number.isFinite(h) && Number.isFinite(m) ? h * 60 + m : NaN; };

// Settings > TAT: the TAT rule of each case page (hours or days) and the working-hours clock the hours use. A rule applies to
// cases that reach its page after saving; cases already waiting there keep their Planned Date.
export default function TatTab() {
  const [config, setConfig] = useState(null);
  const [labels, setLabels] = useState({});
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const [query, setQuery] = useState("");
  const [modal, setModal] = useState(null); // { step } (step null = new rule)
  const [hours, setHours] = useState(null); // working hours being edited
  const [savingHours, setSavingHours] = useState(false);

  useEffect(() => {
    fetch("/api/tat", { cache: "no-store" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error("Could not load the TAT")))).then((data) => {
      setLabels(data.labels);
      setConfig({ steps: data.steps, workingHours: data.workingHours });
      setHours(data.workingHours);
    }).catch((e) => setError(e.message));
  }, []);

  function notify(message) { setToast(message); setTimeout(() => setToast(""), 2400); }

  // Saves the whole config; returns an error message or null.
  async function persist(next, message) {
    const res = await fetch("/api/tat", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return body.error ?? "Could not save";
    setConfig({ steps: body.steps, workingHours: body.workingHours });
    setHours(body.workingHours);
    notify(message);
    return null;
  }

  const rules = useMemo(() => {
    if (!config) return [];
    const q = query.trim().toLowerCase();
    return Object.entries(config.steps).filter(([key, t]) => t.value > 0 && (!q || (labels[key] ?? key).toLowerCase().includes(q))).map(([key, t]) => ({ key, ...t }));
  }, [config, labels, query]);
  const ruleCount = config ? Object.values(config.steps).filter((t) => t.value > 0).length : 0;

  if (!config) return <div className="p-6 text-sm text-slate-400">{error || "Loading..."}</div>;

  const dirty = hours.open !== config.workingHours.open || hours.close !== config.workingHours.close || hours.sundayOff !== config.workingHours.sundayOff;
  async function saveHours() {
    setError("");
    if (!(hours.open >= 0 && hours.close <= 1440 && hours.open < hours.close)) return setError("Opening time must be before closing time.");
    setSavingHours(true);
    const message = await persist({ ...config, workingHours: hours }, "Working hours saved");
    setSavingHours(false);
    if (message) setError(message);
  }
  const removeRule = async (key) => {
    if (!window.confirm(`Remove the TAT rule of ${labels[key] ?? key}? Cases reaching it will have no TAT.`)) return;
    const message = await persist({ ...config, steps: { ...config.steps, [key]: { unit: "days", mode: "inside", value: 0 } } }, "TAT rule removed");
    if (message) setError(message);
  };

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">TAT rules</h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">Planned Date = Timestamp + TAT. A rule applies to cases that reach its page after saving. A page with no rule has no TAT and no overdue alert.</p>
        </div>
        <Button onClick={() => setModal({ step: null })}><span className="inline-flex items-center gap-1.5"><Plus size={16} /> Add TAT rule</span></Button>
      </div>

      <section className="flex flex-wrap items-end gap-x-6 gap-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-5">
        <div className="flex items-center gap-3 pr-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-200"><Clock3 size={17} /></span>
          <div><div className="text-sm font-medium text-slate-800">Working hours</div><div className="text-xs text-slate-500">India time. Hours TAT counts only inside these hours.</div></div>
        </div>
        <label className="text-xs font-medium text-slate-500">Opens<input type="time" className="field mt-1 block w-32 bg-white" value={toTime(hours.open)} onChange={(e) => setHours({ ...hours, open: fromTime(e.target.value) })} /></label>
        <label className="text-xs font-medium text-slate-500">Closes<input type="time" className="field mt-1 block w-32 bg-white" value={toTime(hours.close)} onChange={(e) => setHours({ ...hours, close: fromTime(e.target.value) })} /></label>
        <label className="flex h-10 items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={hours.sundayOff} onChange={(e) => setHours({ ...hours, sundayOff: e.target.checked })} /> Sunday off</label>
        <Button variant="ghost" disabled={!dirty || savingHours} onClick={saveHours}>{savingHours ? "Saving..." : "Save hours"}</Button>
      </section>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">{error}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="text-sm font-medium text-slate-700">{ruleCount} {ruleCount === 1 ? "rule" : "rules"}</div>
          <label className="relative block w-64"><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input className="field pl-9" placeholder="Search page" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
        </div>
        <div className="max-h-[30rem] overflow-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="sticky top-0"><tr><th className={th}>Page</th><th className={th}>System</th><th className={th}>TAT type</th><th className={`${th} text-right`}>TAT</th><th className={`${th} text-right`}>Action</th></tr></thead>
            <tbody>
              {rules.map((r) => (
                <tr key={r.key} className="hover:bg-slate-50/60">
                  <td className={`${td} font-medium text-slate-800`}>{labels[r.key] ?? r.key}</td>
                  <td className={`${td} text-slate-500`}>Case Process</td>
                  <td className={`${td} text-slate-600`}>{TAT_KINDS[tatKind(r)].label}</td>
                  <td className={`${td} text-right tabular-nums text-slate-800`}>{r.value} {r.unit === "hours" ? (r.value === 1 ? "hour" : "hours") : (r.value === 1 ? "day" : "days")}</td>
                  <td className={`${td} text-right`}>
                    <span className="inline-flex gap-1.5">
                      <button onClick={() => setModal({ step: r.key })} aria-label={`Edit ${labels[r.key] ?? r.key}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-50 hover:text-slate-700"><Pencil size={14} /></button>
                      <button onClick={() => removeRule(r.key)} aria-label={`Remove ${labels[r.key] ?? r.key}`} className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600"><Trash2 size={14} /></button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {rules.length === 0 && (
            <div className="px-6 py-14 text-center">
              <div className="text-sm font-medium text-slate-700">{ruleCount === 0 ? "No TAT rules yet" : "No rule matches your search"}</div>
              {ruleCount === 0 && <p className="mt-1 text-sm text-slate-400">Add a rule to give a page a planned date.</p>}
            </div>
          )}
        </div>
      </section>

      {modal && (
        <TatRuleModal open step={modal.step} config={config} labels={labels} onClose={() => setModal(null)}
          onSave={async (page, rule) => {
            const message = await persist({ ...config, steps: { ...config.steps, [page]: rule } }, "TAT saved");
            if (!message) setModal(null);
            return message;
          }} />
      )}
      <Toast message={toast} />
    </div>
  );
}
