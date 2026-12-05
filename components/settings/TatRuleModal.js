"use client";
import { useState } from "react";
import { Check, Clock3, CalendarDays } from "lucide-react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui";
import { TAT_KINDS, plannedDateFor, tatKind } from "@/lib/tat";

const SYSTEMS = [{ key: "case", label: "Case Process" }];
const CHIPS = { hours: [1, 2, 4, 8, 16], days: [1, 2, 3, 5, 7] };
const KIND_ICON = { hoursInside: Clock3, hoursOutside: Clock3, days: CalendarDays };
const istInput = (ms) => new Date(ms + 5.5 * 3600000).toISOString().slice(0, 16); // datetime-local value, India time
const fromIstInput = (text) => new Date(`${text}:00.000Z`).getTime() - 5.5 * 3600000;
const showIst = (iso) => new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });

// Add / edit one page's TAT rule. `step` is set when editing (the page is then fixed).
export default function TatRuleModal({ open, step, config, labels, onClose, onSave }) {
  const editing = Boolean(step);
  const current = step ? config.steps[step] : null;
  const [page, setPage] = useState(step ?? "");
  const [kind, setKind] = useState(current && current.value > 0 ? tatKind(current) : "hoursInside");
  const [value, setValue] = useState(current && current.value > 0 ? String(current.value) : "");
  const [sample, setSample] = useState(() => istInput(Date.now()));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const k = TAT_KINDS[kind];
  const number = Number(value);
  const rule = { unit: k.unit, mode: k.mode, value: number };
  const sampleMs = sample ? fromIstInput(sample) : NaN;
  const planned = number > 0 && !Number.isNaN(sampleMs) ? plannedDateFor(new Date(sampleMs).toISOString(), rule, config.workingHours) : null;

  async function submit(e) {
    e.preventDefault();
    if (!page) return setError("Choose the page.");
    if (!(number > 0)) return setError(`Enter the TAT in ${k.unit} (more than 0).`);
    setSaving(true);
    const message = await onSave(page, rule);
    setSaving(false);
    if (message) setError(message);
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? "Edit TAT rule" : "Add TAT rule"} subtitle="Pick the page and a TAT type, then set the allowed time." maxWidth="max-w-xl">
      <form onSubmit={submit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700">System name
            <select className="field mt-1.5" value="case" disabled={editing} onChange={() => {}}>{SYSTEMS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select>
          </label>
          <label className="block text-sm font-medium text-slate-700">Page / section
            <select className="field mt-1.5" value={page} disabled={editing} onChange={(e) => setPage(e.target.value)}>
              <option value="">Select page</option>
              {Object.keys(config.steps).map((key) => <option key={key} value={key}>{labels[key] ?? key}{config.steps[key].value > 0 ? "  (has a rule)" : ""}</option>)}
            </select>
          </label>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-slate-700">TAT type</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {Object.entries(TAT_KINDS).map(([key, item]) => {
              const Icon = KIND_ICON[key];
              const on = kind === key;
              return (
                <button type="button" key={key} onClick={() => { if (item.unit !== k.unit) setValue(""); setKind(key); }} aria-pressed={on}
                  className={`relative rounded-xl border p-3.5 text-left transition ${on ? "border-brand bg-brand-50 ring-1 ring-brand" : "border-slate-200 bg-white hover:border-slate-300"} ${key === "days" ? "sm:col-span-2" : ""}`}>
                  <span className="flex items-start gap-2.5">
                    <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${on ? "bg-white text-brand-dark" : "bg-slate-50 text-slate-500"}`}><Icon size={15} /></span>
                    <span>
                      <span className="block text-sm font-medium leading-snug text-slate-800">{item.label}</span>
                      <span className="mt-0.5 block text-xs text-slate-500">{item.hint}</span>
                    </span>
                  </span>
                  {on && <Check size={15} className="absolute right-3 top-3 text-brand-dark" />}
                </button>
              );
            })}
          </div>
        </fieldset>

        <label className="block text-sm font-medium text-slate-700">Start from
          <select className="field mt-1.5" disabled value="previous"><option value="previous">Previous stage completed</option></select>
          <span className="mt-1.5 block text-xs font-normal text-slate-400">The clock starts when the case reaches the page (the previous stage's submit time).</span>
        </label>

        <div>
          <label className="block text-sm font-medium text-slate-700">TAT value ({k.unit})
            <input type="number" min="0" step="any" className="field mt-1.5" value={value} placeholder={k.unit === "hours" ? "e.g. 8" : "e.g. 2"} onChange={(e) => { setValue(e.target.value); setError(""); }} />
          </label>
          <div className="mt-2 flex flex-wrap gap-2">
            {CHIPS[k.unit].map((n) => (
              <button type="button" key={n} onClick={() => setValue(String(n))} className={`rounded-full border px-3 py-1 text-xs font-medium transition ${number === n ? "border-brand bg-brand-50 text-brand-dark" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>{n} {n === 1 ? k.unit.slice(0, -1) : k.unit}</button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="text-xs font-semibold text-slate-500">Preview</div>
          <p className="mt-1.5 text-sm text-slate-700">Planned = <b>Previous stage completed</b> + {number > 0 ? number : 0} {k.unit === "hours" ? "working hours" : "days"}</p>
          <label className="mt-3 block text-xs font-medium text-slate-500">Sample start (India time)
            <input type="datetime-local" className="field mt-1 w-60 bg-white" value={sample} onChange={(e) => setSample(e.target.value)} />
          </label>
          <p className="mt-3 text-sm text-slate-700">{planned ? <>Planned date: <b className="text-slate-900">{showIst(planned)}</b></> : <span className="text-slate-400">Enter a TAT value to see the planned date.</span>}</p>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-rose-600">{error}</span>
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : editing ? "Save TAT" : "Submit TAT"}</Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
