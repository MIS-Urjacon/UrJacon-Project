"use client";
import { useState } from "react";
import { CheckCircle2, Paperclip, XCircle } from "lucide-react";
import DropSelect from "@/components/Select";
import { CaseSummary } from "@/components/ui";
import { FormActions, Label } from "./shared";
import QuoteButton from "@/components/steps/QuoteButton";
import CaseDocuments from "@/components/steps/CaseDocuments";
import { docsForMode, STAGE_LABEL, docData, normName } from "@/lib/workflow";

// Document Verification: the whole check of the documents received at Document Receive (owner decision, 2026-12-09).
// Document Receive only uploads the documents and writes the printed names. Here each document is marked Proper or
// Correction Required (a name that does not match the customer is a correction). All proper: the case goes to Login PMSG.
// Any correction: the correction type and reason are written and the case goes back to Document Receive.
const CORRECTION_TYPES = ["Document Correction", "Name Correction", "Owner Change"];
// Where the case goes for each correction type (decided here, owner decision 2026-12-09).
const CORRECTION_GOES = { "Document Correction": "Document Receive (then back here)", "Name Correction": "Login PMSG, then Name Correction and Make Agreement", "Owner Change": "Login PMSG, then Owner Change and Make Agreement" };

export default function NameCheckForm({ row, readOnly, onSubmit, onCancel }) {
  const prev = row.steps?.nameCheck;
  const src = docData(row);
  const verifyDocs = docsForMode(src?.paymentMode); // the documents this case was asked for (payment mode)
  const reference = normName(row.customerName);
  const nameState = (k) => (!src?.[k]?.name ? "none" : normName(src[k].name) === reference ? "match" : "mismatch");
  // A new check starts empty; a case whose documents were already marked at Document Receive (older cases) keeps those marks.
  const [reviews, setReviews] = useState(() =>
    Object.fromEntries(verifyDocs.map(([k]) => [k, src?.[k]?.reviewStatus ?? src?.documentReviews?.[k] ?? (nameState(k) === "mismatch" ? "Correction Required" : "")]))
  );
  const [correctionType, setCorrectionType] = useState("");
  const [correctionReason, setCorrectionReason] = useState("");
  const [remark, setRemark] = useState(prev?.remark ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const isProper = (k) => reviews[k] === "Proper" && nameState(k) !== "mismatch";
  const needsCorrection = (k) => reviews[k] === "Correction Required" || nameState(k) === "mismatch";
  const correctionDocs = verifyDocs.filter(([k]) => needsCorrection(k)).map(([, label]) => label);
  const allMarked = verifyDocs.every(([k]) => reviews[k]);
  const all = allMarked && correctionDocs.length === 0;
  const lastHold = prev?.status === "hold" && prev?.verificationResult === "Correction Required";

  async function submit(e) {
    e.preventDefault();
    setErr("");
    const unmarked = verifyDocs.find(([k]) => !reviews[k] && nameState(k) !== "mismatch");
    if (unmarked) return setErr(`Mark the ${unmarked[1]} as proper or correction required`);
    if (correctionDocs.length && !correctionType) return setErr("Select the required correction type");
    if (correctionDocs.length && !correctionReason.trim()) return setErr("Enter the correction reason");
    setSaving(true);
    const msg = await onSubmit({
      reviews: Object.fromEntries(verifyDocs.map(([k]) => [k, nameState(k) === "mismatch" ? "Correction Required" : reviews[k]])),
      correctionType: correctionDocs.length ? correctionType : "",
      correctionReason: correctionDocs.length ? correctionReason : "",
      remark,
    });
    setSaving(false);
    if (msg) setErr(msg);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 [&>div]:mb-0">
          <CaseSummary row={row} />
        </div>
        <QuoteButton row={row} />
      </div>

      {row.issue?.open && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <div className="font-semibold">Issue reported from {row.issue.fromLabel}: {row.issue.type}</div>
          <div className="mt-1">{row.issue.description}</div>
          <div className="mt-1 text-xs">Once verified, the case returns to {STAGE_LABEL[row.issue.fromStep]}.</div>
        </div>
      )}

      {lastHold && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <div className="font-semibold">Sent back earlier: {prev.correctionType || "correction required"}</div>
          <div className="mt-0.5 text-xs">{prev.correctionReason}{prev.correctionDocuments?.length ? ` (${prev.correctionDocuments.join(", ")})` : ""}. The documents were received again; check them once more.</div>
        </div>
      )}

      {src ? (
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-xl bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
          <span>Received through <b className="text-slate-800">{src.receivedThrough || "-"}</b></span>
          <span>Received on <b className="text-slate-800">{src.receivedDate || "-"}</b></span>
          <span>System <b className="text-slate-800">{src.systemType || "-"}</b></span>
          {src.paymentMode && <span>Payment mode <b className="text-slate-800">{src.paymentMode}</b></span>}
          {src.remark && <span>Document Receive remark <b className="text-slate-800">{src.remark}</b></span>}
        </div>
      ) : (
        <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">No received-document details are saved for this case. Mark the documents directly.</div>
      )}

      <fieldset disabled={readOnly}>
        <legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-400">Check the documents</legend>
        <p className="mb-3 text-sm text-slate-500">The name on every document must match <b className="text-slate-800">{row.customerName}</b>. Open the file, then mark it.</p>
        <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
          {verifyDocs.map(([k, label]) => {
            const d = src?.[k];
            const state = nameState(k);
            const proper = isProper(k);
            const correction = needsCorrection(k);
            return (
              <div key={k} className="grid items-center gap-3 px-4 py-3 lg:grid-cols-[190px_minmax(0,1fr)_240px] lg:gap-4">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${proper ? "bg-emerald-50 text-emerald-600" : correction ? "bg-rose-50 text-rose-600" : "bg-slate-100 text-slate-400"}`}>
                    {correction ? <XCircle size={15} /> : <CheckCircle2 size={15} />}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800">{label}</div>
                    <div className={`text-[11px] font-medium ${proper ? "text-emerald-600" : correction ? "text-rose-600" : "text-slate-400"}`}>
                      {proper ? "Proper" : state === "mismatch" ? "Name does not match" : correction ? "Correction required" : "Not checked"}
                    </div>
                  </div>
                </div>
                <div className="min-w-0 text-sm">
                  <div className={`truncate ${state === "mismatch" ? "font-medium text-rose-600" : "text-slate-600"}`} title={d?.name}>{d?.name ? `Name: ${d.name}` : "No details saved"}</div>
                  {d?.files?.length > 0 ? (
                    <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                      {d.files.map((f, i) => (
                        <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-brand-dark hover:underline">
                          <Paperclip size={13} /> {k === "aadhaar" ? (i === 0 ? "Front" : "Back") : "View file"}
                        </a>
                      ))}
                    </div>
                  ) : (
                    <div className="mt-1 text-xs text-rose-600">No file uploaded</div>
                  )}
                </div>
                <div className="flex h-10 overflow-hidden rounded-lg border border-slate-200 bg-white text-xs font-semibold" role="radiogroup" aria-label={`${label} check`}>
                  {["Proper", "Correction Required"].map((value) => {
                    const on = (value === "Correction Required" && state === "mismatch") || reviews[k] === value;
                    return (
                      <label key={value} className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-2 transition first:border-r first:border-slate-200 ${on ? (value === "Proper" ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700") : "text-slate-500 hover:bg-slate-50"} ${state === "mismatch" && value === "Proper" ? "cursor-not-allowed opacity-50" : ""}`}>
                        <input type="radio" className="sr-only" name={`${k}-check`} value={value} checked={on} disabled={state === "mismatch" && value === "Proper"} onChange={() => setReviews((cur) => ({ ...cur, [k]: value }))} />
                        {value === "Proper" ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                        {value === "Proper" ? "Proper" : "Needs correction"}
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </fieldset>

      {correctionDocs.length > 0 && (
        <fieldset disabled={readOnly} className="rounded-xl border border-amber-200 bg-amber-50/50 p-4">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wider text-amber-700">Correction required</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label>
              <Label required>Correction Type</Label>
              <DropSelect className="field" value={correctionType} onChange={(event) => setCorrectionType(event.target.value)}>
                <option value="">Select</option>
                {CORRECTION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </DropSelect>
            </label>
            <label>
              <Label required>Correction Reason</Label>
              <input className="field" value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} placeholder="What has to be corrected" />
            </label>
          </div>
          <p className="mt-3 text-xs text-amber-700">Correction needed in: <b>{correctionDocs.join(", ")}</b>. {correctionType ? <>The case goes to <b>{CORRECTION_GOES[correctionType]}</b>.</> : "Select the correction type: it decides where the case goes."}</p>
        </fieldset>
      )}

      <CaseDocuments row={row} defaultOpen={false} title="Received documents (view / print)" />

      <fieldset disabled={readOnly}>
        <label className="block">
          <Label>Remark</Label>
          <input className="field" placeholder="Optional" value={remark} onChange={(e) => setRemark(e.target.value)} />
        </label>
      </fieldset>

      {!readOnly && (
        <div className={`rounded-lg px-4 py-3 text-sm ${all ? "bg-emerald-50 text-emerald-800" : correctionDocs.length ? "bg-amber-50 text-amber-800" : "bg-slate-50 text-slate-500"}`}>
          {all
            ? row.issue?.open
              ? `All documents are proper. The issue will be resolved and the case returns to ${STAGE_LABEL[row.issue.fromStep]}.`
              : "All documents are proper. This case will move to Login PMSG."
            : correctionDocs.length
            ? `Correction required for ${correctionDocs.join(", ")}.${correctionType ? ` The case goes to ${CORRECTION_GOES[correctionType]}.` : ""}`
            : "Mark every document as proper or correction required."}
        </div>
      )}

      <FormActions
        readOnly={readOnly}
        onCancel={onCancel}
        saving={saving}
        error={err}
        submitLabel={all ? (row.issue?.open ? "Verify & resolve issue" : "Verify & send to Login PMSG") : correctionDocs.length ? (correctionType === "Name Correction" || correctionType === "Owner Change" ? "Verify & send to Login PMSG" : "Send back to Document Receive") : "Verify"}
      />
    </form>
  );
}
