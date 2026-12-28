"use client";

import { useEffect, useState } from "react";
import DropSelect from "@/components/Select";
import FileUpload from "@/components/FileUpload";
import CaseDetails from "@/components/steps/CaseDetails";
import CaseDocuments, { DOCUMENT_STEPS } from "@/components/steps/CaseDocuments";
import { importantDetails } from "@/lib/caseDetails";
import { materialDefault, materialItems } from "@/lib/materials";
import { CaseSummary } from "@/components/ui";
import { FormActions, Label } from "./shared";
import { HOLD_REASONS, PROCESS_CONFIG, RECEIPT_STATUS, receiptStatusRequired } from "@/lib/processConfig";
import { billDcrVisit, pendingBillDcr, surveyReportDone } from "@/lib/workflow";

// Steps whose "no" answer sends the case to Document Receive as an issue.
const SEND_BACK = {
  jeInspection: { key: "jeApproval", value: "Rejected", earlier: "Earlier JE rejection", placeholder: "Correction needed before the JE inspects again (required)", button: "Reject & send to Inspection Pending" },
  portalInspectionApproval: { key: "portalStatus", value: "Revert", earlier: "Earlier portal revert", placeholder: "Why the portal reverted the inspection (required)", button: "Revert & send to Document Receive" },
};

export default function ReferenceStepForm({ stepKey, row, readOnly, onSubmit, onCancel }) {
  const config = PROCESS_CONFIG[stepKey];
  const previous = row.steps?.[stepKey];
  const installation = stepKey === "installationComplete";
  const billDcr = stepKey === "billDcr" && !readOnly;
  const dcrDraft = billDcr ? pendingBillDcr(row) : null;
  const [form, setForm] = useState(() => ({
    workStatus: config.noStatus ? "Done" : previous?.workStatus ?? "",
    receiptStatus: previous?.receiptStatus ?? "",
    holdCode: previous?.holdCode ?? "",
    retryDate: previous?.retryDate ?? "",
    remark: previous?.remark ?? "",
    ...(installation ? { latitude: previous?.latitude ?? null, longitude: previous?.longitude ?? null } : {}),
    ...Object.fromEntries(config.fields.map((item) => [item.key, initialFieldValue(row, previous, item)])),
    // A JE rejection is shown above; the approval and remark start empty so the new result is recorded fresh.
    ...(SEND_BACK[stepKey] && previous?.[SEND_BACK[stepKey].key] === SEND_BACK[stepKey].value ? { [SEND_BACK[stepKey].key]: "", remark: "" } : {}),
  }));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [error, setError] = useState("");
  // Dropdowns that read Settings > System Masters (e.g. Installer); a saved value that left the list stays selectable.
  const [masters, setMasters] = useState({});
  useEffect(() => {
    if (!config.fields.some((item) => item.master)) return;
    fetch("/api/masters").then((r) => (r.ok ? r.json() : {})).then(setMasters).catch(() => {});
  }, [config.fields]);
  const optionsOf = (item) => {
    if (!item.master) return item.options;
    const list = masters[item.master] ?? [];
    const current = form[item.key];
    return current && !list.includes(current) ? [...list, current] : list;
  };
  const visible = (item) => !item.hidden
    && !(item.notForLoan && row.steps?.paymentWorkStart?.cashOrLoan === "Loan")
    && (!item.showWhen || form[item.showWhen.key] === item.showWhen.value)
    && (!billDcr || item.key !== (dcrDraft ? "dcrFiles" : "workCompletionFiles"));
  const receipt = Boolean(config.receiptStatus); // Accounts Cash Receipt: Receipt Status replaces Status + Hold Reason Code
  const hold = receipt ? form.receiptStatus === RECEIPT_STATUS.BELOW : form.workStatus === "Not Done";
  // Rejected / reverted: the remark is mandatory and the case goes to Document Receive as an issue.
  const sendBack = SEND_BACK[stepKey];
  const jeRejected = Boolean(sendBack) && form[sendBack.key] === sendBack.value;
  const remarkRequired = hold || jeRejected || (receipt && form.receiptStatus === RECEIPT_STATUS.WITHOUT);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  // True when this page sits inside another site's frame (for example an embedded copy): the browser then asks for
  // location only if that site allows it (allow="geolocation" on its iframe), otherwise it refuses without any pop-up.
  const inFrame = () => { try { return window.self !== window.top; } catch { return true; } };

  function captureLocation() {
    setError("");
    setLocationError("");
    if (!navigator.geolocation || !window.isSecureContext) {
      setLocationError("Live location needs a browser that supports it and a secure (https) connection.");
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setForm((current) => ({
          ...current,
          latitude: Number(coords.latitude.toFixed(7)),
          longitude: Number(coords.longitude.toFixed(7)),
        }));
        setLocating(false);
      },
      (failure) => {
        setLocating(false);
        setLocationError(
          failure.code === 1
            ? inFrame()
              ? "The browser blocked location because this page is opened inside another site. Open it in its own tab with the link below, then capture the location."
              : "Location is blocked for this site. Click the lock icon next to the address bar, set Location to Allow, reload the page and try again. Also check that the device's location (GPS) is on."
            : failure.code === 3
            ? "The location took too long. Go to an open area, make sure GPS / location is on, and try again."
            : "Could not read the device location. Make sure location is turned on for this device and try again.",
        );
      },
      { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 },
    );
  }

  async function submit(event) {
    event.preventDefault();
    if (uploading || locating) return;
    setError("");
    if (installation && (form.latitude == null || form.longitude == null)) return setError("Capture the installation location.");
    if (billDcr && !form[dcrDraft ? "workCompletionFiles" : "dcrFiles"].length) {
      return setError(dcrDraft ? "Upload a Work Completion image." : "Upload DCR.");
    }
    setSaving(true);
    try {
      const message = billDcr
        ? await onSubmit(form, {
          action: dcrDraft ? "complete-bill-dcr" : "save-dcr",
          visit: billDcrVisit(row),
          fileRevision: dcrDraft?.revision,
        })
        : await onSubmit(receipt ? { ...form, workStatus: hold ? "Not Done" : "Done", holdCode: hold ? "H11" : "" } : form);
      if (message) setError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <CaseSummary row={row} />
      <CaseDetails items={importantDetails(row, stepKey)} />
      {DOCUMENT_STEPS.includes(stepKey) && <CaseDocuments row={row} />}
      {["dispatch", "cashDispatch"].includes(stepKey) && !surveyReportDone(row) && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          The survey is not completed for this case. Dispatch is blocked until the survey report is filled on the Survey List page.
        </div>
      )}
      {sendBack && previous?.[sendBack.key] === sendBack.value && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <div className="font-semibold">{sendBack.earlier}{previous.jeVisitDate ? ` (${previous.jeVisitDate})` : ""}</div>
          <div className="mt-1">{previous.remark}</div>
          <div className="mt-1 text-xs">{row.issue?.fromStep === stepKey && !row.issue.open ? "The issue was fixed in Document Receive. Record the result again." : "Record the result again."}</div>
        </div>
      )}
      <div className="rounded-lg bg-sky-50 px-4 py-3 text-sm text-sky-700">
        <b>Owner:</b> {config.owner} · {config.subtitle}
      </div>
      {dcrDraft && <p className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">DCR saved. Upload Work Completion to complete this step.</p>}
      {config.sheetLink && (
        <div>
          <a href={config.sheetLink.url} target="_blank" rel="noopener noreferrer" className="inline-flex rounded-lg border border-brand px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-50">
            {config.sheetLink.label}
          </a>
          <p className="mt-1.5 text-xs text-slate-500">{config.sheetLink.hint ?? "Track and make the reference in this sheet, then complete the step here."}</p>
        </div>
      )}
      {receipt && (
        <fieldset disabled={readOnly}>
          <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Receipt result</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Select label="Receipt Status" required={receiptStatusRequired(row)} value={form.receiptStatus} options={Object.values(RECEIPT_STATUS)} onChange={(value) => set("receiptStatus", value)} />
            {hold && <Field label="Retry / Follow-up Date" type="date" value={form.retryDate} onChange={(value) => set("retryDate", value)} />}
          </div>
          {form.receiptStatus === RECEIPT_STATUS.BELOW && <p className="mt-2 text-xs text-amber-700">The case stays in Pending on hold until the 90% cash is received.</p>}
          {form.receiptStatus === RECEIPT_STATUS.WITHOUT && <p className="mt-2 text-xs text-amber-700">Upload the invoice and write who approved dispatch in the remark.</p>}
        </fieldset>
      )}
      {!config.noStatus && !receipt && <fieldset disabled={readOnly}>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Step result</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Status" required value={form.workStatus} options={["Done", "Not Done"]} onChange={(value) => set("workStatus", value)} />
          {hold && config.holds?.length > 0 && <Select label="Hold Reason Code" required value={form.holdCode} options={config.holds.map((code) => [code, `${code} · ${HOLD_REASONS[code]}`])} onChange={(value) => set("holdCode", value)} />}
          {hold && <Field label="Retry / Follow-up Date" type="date" value={form.retryDate} onChange={(value) => set("retryDate", value)} />}
        </div>
      </fieldset>}
      {config.fields.length > 0 && <fieldset disabled={readOnly || hold}>
        <legend className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-400">Required details</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          {config.fields.filter(visible).map((item) => item.type === "files" ? (
            <div key={item.key} className="sm:col-span-2">
              {item.sheetUrl && !readOnly && (
                <a href={item.sheetUrl} target="_blank" rel="noopener noreferrer" className="mb-3 inline-flex rounded-lg border border-brand px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-50">
                  Make Quotation in Google Sheets
                </a>
              )}
              <Label required={item.required || (billDcr && item.key === "workCompletionFiles")}>{item.label}</Label>
              {item.groups ? (
                <GroupedFiles item={item} row={row} value={form[item.key]} onChange={(files) => set(item.key, files)} readOnly={readOnly || hold} />
              ) : item.readOnlySource && !form[item.key]?.length ? (
                <p className="text-sm text-slate-500">No saved invoice is available for this case.</p>
              ) : <FileUpload
                files={form[item.key]}
                onChange={(files) => set(item.key, files)}
                max={item.max ?? 5}
                readOnly={readOnly || hold || Boolean(item.readOnlySource) || Boolean(item.locked) || ((billDcr || Boolean(item.sheetUrl)) && saving)}
                imageOnly={item.imageOnly}
                showDownload={Boolean(item.locked)}
                downloadAll={Boolean(item.locked)}
                folder={item.sheetUrl ? "Quotations" : undefined}
                onUploadingChange={item.sheetUrl || (billDcr && !item.readOnlySource) ? setUploading : undefined}
              />}
              {item.autoFrom && form[item.key]?.length > 0 && <AutoHint>{item.autoFrom}</AutoHint>}
            </div>
          ) : item.type === "materials" ? (
            <div key={item.key} className="sm:col-span-2">
              <MaterialEditor value={form[item.key]} onChange={(text) => set(item.key, text)} readOnly={readOnly || hold} />
            </div>
          ) : item.type === "select" ? (
            <Select key={item.key} label={item.label} required={item.required} value={form[item.key]} options={optionsOf(item)} onChange={(value) => set(item.key, value)} hint={form[item.key] ? item.autoFrom : ""} />
          ) : (
            <Field key={item.key} label={item.label} required={item.required || Boolean(item.showWhen)} type={item.type} value={form[item.key]} onChange={(value) => set(item.key, value)} hint={form[item.key] !== "" ? item.autoFrom : ""} />
          ))}
          {installation && (
            <div className="sm:col-span-2">
              <Label required>Installation Location</Label>
              {!readOnly && (
                <button type="button" onClick={captureLocation} disabled={locating || saving} className="rounded-lg border border-brand px-3 py-2 text-sm font-semibold text-brand-dark hover:bg-brand-50 disabled:opacity-50">
                  {locating ? "Capturing..." : form.latitude != null ? "Capture Again" : "Capture Live Location"}
                </button>
              )}
              {form.latitude != null && form.longitude != null && (
                <p className="mt-2 text-sm text-slate-600">Latitude {form.latitude} · Longitude {form.longitude}</p>
              )}
              {locationError && (
                <p className="mt-2 text-sm text-red-600">
                  {locationError}
                  {inFrame() && <> <a href={typeof window !== "undefined" ? window.location.href : "#"} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Open in a new tab</a></>}
                </p>
              )}
            </div>
          )}
        </div>
      </fieldset>}
      {(!billDcr || dcrDraft) && <label className="block">
        <Label required={remarkRequired}>Remark</Label>
        <textarea className="field !h-auto py-2.5" rows={3} disabled={readOnly} value={form.remark} onChange={(event) => set("remark", event.target.value)} placeholder={hold ? "Explain the hold and next action" : jeRejected ? sendBack?.placeholder : receipt && form.receiptStatus === RECEIPT_STATUS.WITHOUT ? "Who approved dispatch without cash or down payment, and when the payment is expected" : "Optional remark"} />
      </label>}
      <FormActions readOnly={readOnly} onCancel={onCancel} saving={saving || uploading || locating} error={error} submitLabel={billDcr && !dcrDraft ? "Submit DCR" : hold ? "Save on Hold" : jeRejected ? sendBack.button : stepKey === "inspectionFile" && row.state === "Odisha" ? "Move to Commissioning" : "Complete Step"} />
    </form>
  );
}

// One upload field shown as labelled sections (Inspection File: DCR, Work Completion, Plant Geotag, Additional Files).
// The saved value stays a single list; each file is placed in the section of the page it came from, anything else in the last one.
function GroupedFiles({ item, row, value, onChange, readOnly }) {
  const max = item.max ?? 5;
  const [groups, setGroups] = useState(() => {
    const placed = Object.fromEntries(item.groups.map((g) => [g.label, []]));
    const last = item.groups.at(-1).label;
    for (const file of value ?? []) {
      const home = item.groups.find((g) => g.step && (row.steps?.[g.step]?.[g.key] ?? []).some((f) => f.url === file.url));
      placed[home?.label ?? last].push(file);
    }
    return placed;
  });
  const total = Object.values(groups).reduce((sum, list) => sum + list.length, 0);
  const change = (label, files) => {
    const next = { ...groups, [label]: files };
    setGroups(next);
    onChange(item.groups.flatMap((g) => next[g.label]).slice(0, max));
  };
  return (
    <div className="divide-y divide-slate-100 rounded-lg border border-slate-200">
      {item.groups.map((g) => (
        <div key={g.label} className="flex flex-col gap-1.5 px-3 py-2 sm:flex-row sm:items-center sm:gap-4">
          <div className="shrink-0 sm:w-40">
            <div className="text-[13px] font-medium text-slate-700">{g.label}</div>
            <div className="text-[11px] leading-tight text-slate-400">{g.hint}</div>
          </div>
          <div className="min-w-0 flex-1">
            <FileUpload compact files={groups[g.label]} onChange={(files) => change(g.label, files)} max={Math.max(groups[g.label].length, max - (total - groups[g.label].length))} readOnly={readOnly || Boolean(g.locked)} showDownload={Boolean(g.locked)} downloadAll />
          </div>
        </div>
      ))}
    </div>
  );
}

function initialFieldValue(row, previous, item) {
  const saved = previous?.[item.key];
  if (item.readOnlySource) {
    const files = row.steps?.[item.readOnlySource]?.[item.key];
    return (files?.length ? files : saved ?? []).slice(0, item.max ?? 5);
  }
  if (hasValue(saved)) return saved;
  if (item.defaultSources?.length && item.type === "files") {
    const files = item.defaultSources.flatMap(({ step, key }) => row.steps?.[step]?.[key] ?? []);
    if (files.length) return [...new Map(files.map((file) => [file.url, file])).values()].slice(0, item.max ?? 5);
  }
  if (item.defaultStep) {
    const value = row.steps?.[item.defaultStep]?.[item.defaultKey];
    if (hasValue(value)) return value;
  }
  if (item.defaultCalculation === "materialList") return materialDefault(row);
  if (item.defaultRow && hasValue(row[item.defaultRow])) return row[item.defaultRow];
  if (item.defaultByState && hasValue(item.defaultByState[row.state])) return item.defaultByState[row.state];
  if (item.defaultCalculation === "priceMinusSubsidy") {
    return Math.max(0, Number(row.dealAmount || 0) - Number(row.quotationSubsidy || 0)) || "";
  }
  return item.type === "files" ? [] : "";
}

// The material list of a dispatch in one place: item and quantity per row, filled from the system and the
// survey report. Quantities (and items) can be corrected; it is saved as "Item — qty" lines.
const parseMaterials = (text) =>
  String(text ?? "").split("\n").filter((line) => line.trim()).map((line) => {
    const at = line.lastIndexOf(" — ");
    return at > 0 ? { item: line.slice(0, at), qty: line.slice(at + 3) } : { item: line, qty: "" };
  });
const joinMaterials = (rows) => rows.filter((row) => row.item.trim()).map((row) => (row.qty.trim() ? `${row.item.trim()} — ${row.qty.trim()}` : row.item.trim())).join("\n");

function MaterialEditor({ value, onChange, readOnly }) {
  const rows = parseMaterials(value);
  const update = (index, patch) => onChange(joinMaterials(rows.map((row, i) => (i === index ? { ...row, ...patch } : row))));
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200">
      <div className="flex items-center justify-between bg-slate-50 px-4 py-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Material list <span className="text-rose-500">*</span></div>
        <div className="text-[11px] text-slate-400">From the survey report. Change a quantity if needed.</div>
      </div>
      {/* Two items per row (item + its own quantity); a long note takes the whole row. */}
      <div className="grid grid-cols-2 gap-x-px bg-slate-100">
        {rows.map((row, index) => (
          <div key={index} className={`flex items-center gap-2 border-t border-slate-100 bg-white px-3 py-1 ${row.item.length > 38 ? "col-span-2" : ""}`}>
            <input className="min-w-0 flex-1 bg-transparent py-1 text-[13px] text-slate-700 outline-none" disabled={readOnly} value={row.item} onChange={(event) => update(index, { item: event.target.value })} />
            <input className="w-20 shrink-0 rounded-md border border-slate-200 px-2 py-1 text-right text-[13px] font-semibold text-slate-800 outline-none focus:border-brand" disabled={readOnly} value={row.qty} onChange={(event) => update(index, { qty: event.target.value })} />
            {!readOnly && <button type="button" aria-label="Remove item" onClick={() => onChange(joinMaterials(rows.filter((_, i) => i !== index)))} className="text-slate-300 hover:text-rose-500">×</button>}
          </div>
        ))}
      </div>
      {!readOnly && (
        <button type="button" onClick={() => onChange(`${joinMaterials(rows)}${rows.length ? "\n" : ""}New item — `)} className="w-full border-t border-slate-100 px-4 py-1.5 text-left text-xs font-semibold text-brand-dark hover:bg-slate-50">
          + Add item
        </button>
      )}
    </section>
  );
}

function hasValue(value) {
  return Array.isArray(value) ? value.length > 0 : value !== undefined && value !== null && value !== "";
}

function AutoHint({ children }) {
  return <div className="mt-1.5 text-xs font-medium text-brand-dark">Auto-filled from {children}</div>;
}

function Field({ label, required, type = "text", value, onChange, hint }) {
  return <label className="block"><Label required={required}>{label}</Label><input className="field" required={required} type={type} min={type === "number" ? 0 : undefined} value={value ?? ""} onChange={(event) => onChange(event.target.value)} />{hint && <AutoHint>{hint}</AutoHint>}</label>;
}

function Select({ label, required, value, options, onChange, hint }) {
  return <label className="block"><Label required={required}>{label}</Label><DropSelect className="field" required={required} value={value ?? ""} onChange={(event) => onChange(event.target.value)}><option value="">Select</option>{options.map((option) => { const [key, text] = Array.isArray(option) ? option : [option, option]; return <option key={key} value={key}>{text}</option>; })}</DropSelect>{hint && <AutoHint>{hint}</AutoHint>}</label>;
}
