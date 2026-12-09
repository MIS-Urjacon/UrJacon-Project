"use client";

import { useState } from "react";
import FileUpload from "@/components/FileUpload";
import CaseDetails from "@/components/steps/CaseDetails";
import CaseDocuments from "@/components/steps/CaseDocuments";
import { CaseSummary, DateCell } from "@/components/ui";
import { importantDetails } from "@/lib/caseDetails";
import { canAssign } from "@/lib/assign";
import { correctionAssigned, correctionFileFor, correctionVisit } from "@/lib/correctionFile";
import { useMe } from "@/lib/useMe";
import { PROCESS_CONFIG } from "@/lib/processConfig";
import { FormActions, Label } from "./shared";

// Name Correction / Owner Change. 1) Prepare the file and mark it ready (the status changes, the case stays on this page).
// 2) On the list, Assign shows every employee; the case stays here for admin and the chosen employee, who completes it in
// this popup. Only then the case moves to Make Agreement.
export default function CorrectionFileForm({ stepKey, row, readOnly, onSubmit, onCancel }) {
  const config = PROCESS_CONFIG[stepKey];
  const [nameField, fileField] = config.fields;
  const me = useMe();
  const file = readOnly ? null : correctionFileFor(row, stepKey);
  const previous = readOnly ? row.steps?.[stepKey] : file?.data;
  const [name, setName] = useState(previous?.[nameField.key] ?? "");
  const [files, setFiles] = useState(previous?.[fileField.key] ?? []);
  const [remark, setRemark] = useState(previous?.remark ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const onward = "Make Agreement";
  const readyAt = file?.readyAt ?? (readOnly ? previous?.fileReadyAt : null);
  const canPrepare = !readOnly && !readyAt;
  const assigned = correctionAssigned(row, file);
  const canComplete = !readOnly && assigned && Boolean(me) && (canAssign(me) || (row.assignedToIds ?? [row.assignedTo]).includes(me.id));

  async function submit(event) {
    event.preventDefault();
    if (saving || uploading || (!canPrepare && !canComplete)) return;
    setError("");
    if (canComplete && !files.length) return setError("Upload at least one document.");
    setSaving(true);
    try {
      const message = await onSubmit(
        canPrepare ? { [nameField.key]: name, remark } : { [fileField.key]: files },
        { action: canPrepare ? "file-ready" : "submit", visit: correctionVisit(row, stepKey), fileRevision: file?.revision }
      );
      if (message) setError(message);
    } catch {
      setError("Could not save the case. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <CaseSummary row={row} />
      <CaseDetails items={importantDetails(row, stepKey)} />
      <CaseDocuments row={row} />
      {readyAt && (
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <div className="font-semibold">File ready by {file?.readyByName ?? previous?.fileReadyBy} · <DateCell value={readyAt} /></div>
          {!readOnly && !assigned && <p className="mt-1">Tick this case on the list and use Assign to choose the employee who will complete it.</p>}
          {!readOnly && assigned && <p className="mt-1">Assigned to {row.assignedToName || "an employee"}{canComplete ? `. Upload the document and complete this step to send the case to ${onward}.` : `: they complete it, then the case moves to ${onward}.`}</p>}
        </div>
      )}
      <label className="block">
        <Label required={canPrepare}>{nameField.label}</Label>
        <input className="field" value={name} onChange={(event) => setName(event.target.value)} required={canPrepare} readOnly={!canPrepare || saving} />
      </label>
      {(canComplete || readOnly || (readyAt && files.length > 0)) && (
        <div>
          <Label required={canComplete}>{fileField.label}</Label>
          <FileUpload files={files} onChange={setFiles} onUploadingChange={setUploading} max={fileField.max} readOnly={!canComplete || saving} showDownload folder="Documents" />
        </div>
      )}
      <label className="block">
        <Label>Remark</Label>
        <textarea className="field min-h-20" maxLength={1000} value={remark} onChange={(event) => setRemark(event.target.value)} readOnly={!canPrepare || saving} />
      </label>
      <FormActions
        readOnly={!canPrepare && !canComplete}
        onCancel={onCancel}
        saving={saving || uploading}
        error={error}
        submitLabel={canPrepare ? "Mark File Ready" : `Complete & Send to ${onward}`}
      />
    </form>
  );
}
