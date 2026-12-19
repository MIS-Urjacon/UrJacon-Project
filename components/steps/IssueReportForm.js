"use client";
import { useState } from "react";
import DropSelect from "@/components/Select";
import FileUpload from "@/components/FileUpload";
import { CaseSummary } from "@/components/ui";
import { FormActions, Label } from "./shared";
import { ISSUE_TYPES } from "@/lib/issues";
import { STAGE_LABEL } from "@/lib/workflow";
import { FIX_DOCUMENTS } from "@/lib/fixDocuments";

const FIX_TYPE = "Fix document";

// Popup to report a problem on any step after Document Verification. `onSubmit(data)`
// returns an error string or null; the case then moves to Document Verification.
// allowFixDocument (case step pages only): adds the type "Fix document" = a customer document is uploaded again from Issues & Problems;
// the case does not move.
export default function IssueReportForm({ row, stepKey, count = 1, stageLabel, notice, allowFixDocument = false, onSubmit, onCancel }) {
  const [type, setType] = useState("");
  const [fixDocument, setFixDocument] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (!type) return setErr("Select the issue type");
    if (type === FIX_TYPE && !fixDocument) return setErr("Select the document to fix");
    if (!description.trim()) return setErr("Describe the issue");
    setSaving(true);
    const msg = await onSubmit({ type, description, files, ...(type === FIX_TYPE ? { fixDocument } : {}) });
    setSaving(false);
    if (msg) setErr(msg);
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <CaseSummary row={row} />
      {count > 1 && <div className="-mt-3 text-sm font-medium text-slate-600">This issue will be reported for all {count} selected {stageLabel ? "leads" : "cases"}.</div>}
      <div className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Reported from <b>{stageLabel ?? STAGE_LABEL[stepKey]}</b>.{" "}
        {type === FIX_TYPE ? "The case does not move. The document is uploaded again from Issues & Problems." : notice ?? `The case will move to Document Receive with these details. After it is fixed and verified, it returns to ${STAGE_LABEL[stepKey]}.`}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <Label required>Issue Type</Label>
          <DropSelect className="field" required value={type} onChange={(e) => setType(e.target.value)}>
            <option value="">Select</option>
            {ISSUE_TYPES.map((t) => (
              <option key={t}>{t}</option>
            ))}
            {allowFixDocument && <option value={FIX_TYPE}>{FIX_TYPE} (upload a customer document again)</option>}
          </DropSelect>
        </label>
        {type === FIX_TYPE && (
          <label className="block">
            <Label required>Document to fix</Label>
            <DropSelect className="field" required value={fixDocument} onChange={(e) => setFixDocument(e.target.value)}>
              <option value="">Select the document</option>
              {Object.entries(FIX_DOCUMENTS).map(([key, [label]]) => <option key={key} value={key}>{label}</option>)}
            </DropSelect>
          </label>
        )}
        <label className="block sm:col-span-2">
          <Label required>Issue Details</Label>
          <textarea
            className="field min-h-24 resize-y"
            placeholder="Explain what is not working, e.g. customer login is not happening on PMSG portal..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </label>
      </div>
      <div>
        <Label>Screenshots / Documents (optional)</Label>
        <FileUpload files={files} onChange={setFiles} max={3} folder="Issues" />
      </div>
      <FormActions onCancel={onCancel} saving={saving} error={err} submitLabel="Report issue" />
    </form>
  );
}
