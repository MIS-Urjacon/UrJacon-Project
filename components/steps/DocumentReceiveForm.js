"use client";
import { useEffect, useState } from "react";
import DropSelect from "@/components/Select";
import { CheckCircle2, Copy, ChevronDown, FileCheck2, XCircle } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { CaseSummary } from "@/components/ui";
import { FormActions, Label } from "./shared";
import { NAME_DOCS, CHEQUE_DOCS, docsForMode, STAGE_LABEL, normName } from "@/lib/workflow";
import { documentIssueReturnStep } from "@/lib/issues";
import QuoteButton from "@/components/steps/QuoteButton";
import DocumentPricing from "@/components/steps/DocumentPricing";
import BpScField from "@/components/leads/BpScField";
import WhatsAppFiles from "@/components/steps/WhatsAppFiles";

// Document Receive only RECEIVES the documents (owner decision, 2026-12-09): upload each file and write the name printed on it.
// The check (Proper / correction) and the correction details are done at Document Verification; a document sent back from there
// is uploaded again here and the case returns to Document Verification.
export default function DocumentReceiveForm({ row, readOnly, onSubmit, onCancel }) {
  const prev = row.steps?.documentReceive;
  // Sent back by Document Verification: its correction details and the documents that need a new file.
  const sentBack = row.stage === "documentReceive" && row.steps?.nameCheck?.status === "hold" ? row.steps.nameCheck : null;
  const flagged = (k) => sentBack?.documentReviews?.[k] === "Correction Required";
  const [docs, setDocs] = useState(() =>
    Object.fromEntries(
      [...NAME_DOCS, ...CHEQUE_DOCS].map(([k]) => [k, {
        name: prev?.[k]?.name ?? "",
        files: k === "aadhaar" ? (prev?.[k]?.files ?? []).slice(0, 1) : prev?.[k]?.files ?? [],
      }])
    )
  );
  const [aadhaarBackFiles, setAadhaarBackFiles] = useState(() => (prev?.aadhaar?.files ?? []).slice(1, 2));
  const [aadhaarUploads, setAadhaarUploads] = useState(0);
  const [copying, setCopying] = useState(false); // a WhatsApp file is being copied
  const [systemType, setSystemType] = useState(prev?.systemType ?? "");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");
  const [receivedThrough, setReceivedThrough] = useState(prev?.receivedThrough ?? "");
  // Cash / Loan chosen here is picked up by Payment Work Start (which keeps its own field).
  const [paymentMode, setPaymentMode] = useState(prev?.paymentMode ?? row.preferredPaymentMode ?? "");
  // Additional Cash Receipt (optional, Loan / Subsidy Cheque): cash received on top of the loan, for example a large bill with a smaller loan.
  const [additionalCash, setAdditionalCash] = useState(prev?.additionalCash ? String(prev.additionalCash) : "");
  const [terracePhoto, setTerracePhoto] = useState(prev?.terracePhotoFiles ?? []); // mandatory for Chhattisgarh and Odisha
  const [ownership, setOwnership] = useState(prev?.ownershipFiles ?? []); // Ownership Doc / Salary Slip
  const [agreement, setAgreement] = useState(prev?.paymentAgreementFiles ?? []); // Payment Agreement image (Subsidy Cheque only)
  // The case price comes from the price list here (not from a quotation).
  const [pricing, setPricing] = useState(() => ({
    kw: prev?.pricing?.kw ?? row.kwWanted ?? "",
    price: prev?.pricing?.price ?? (Number(row.dealAmount) || ""),
    centralSubsidy: prev?.pricing?.centralSubsidy ?? "",
    stateSubsidy: prev?.pricing?.stateSubsidy ?? "",
    productCode: prev?.pricing?.productCode ?? row.productCode ?? "",
    gridType: prev?.pricing?.gridType ?? (row.productInterested === "Hybrid" ? "Hybrid" : "On-grid"),
    dcrType: prev?.pricing?.dcrType ?? "DCR",
    panelBrand: prev?.pricing?.panelBrand ?? row.brand ?? "",
  }));
  // Pricing and the other details filled at Lead / Quotation (older cases are read from their lead).
  const [lead, setLead] = useState(null);
  useEffect(() => {
    if (!row.leadId) return;
    const controller = new AbortController();
    fetch(`/api/leads/${encodeURIComponent(row.leadId)}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then(setLead)
      .catch(() => {});
    return () => controller.abort();
  }, [row.leadId]);
  const pick = (key) => row[key] || lead?.[key];
  // Already filled on the Lead page: not asked again here.
  const known = {
    kw: Number(pick("kwWanted")) > 0 ? pick("kwWanted") : "",
    productCode: pick("productCode") || "",
    panelBrand: pick("brand") || "",
    gridType: pick("productInterested") === "Hybrid" ? "Hybrid" : pick("productInterested") === "On-grid" ? "On-grid" : "",
  };
  const [remark, setRemark] = useState(prev?.remark ?? "");
  const [bpSc, setBpSc] = useState(row.bpScNumber ?? ""); // mandatory here: a lead may not have it yet
  const [receivedDate, setReceivedDate] = useState(prev?.receivedDate ?? new Date().toISOString().slice(0, 10));

  const ref = normName(row.customerName);
  // The documents asked depend on the payment mode (Cash / Loan / Subsidy Cheque): see docsForMode in lib/workflow.js.
  const activeDocs = docsForMode(paymentMode);
  const extraCashAllowed = ["Loan", "Subsidy Cheque"].includes(paymentMode); // the Additional Cash Receipt option
  const nameState = (k) => (!docs[k].name.trim() ? "empty" : normName(docs[k].name) === ref ? "match" : "mismatch");
  const subsidyCheque = paymentMode === "Subsidy Cheque";
  // The Terrace geotag photo, the Payment Agreement (Subsidy Cheque, after Cheque 1 and 2) and the Ownership Doc are rows of the same
  // document list: file only (no printed name). The geotag photo and the agreement are required, the Ownership Doc is optional.
  const fileRows = [
    { key: "terracePhoto", label: "Terrace Geotag Photo", required: true, files: terracePhoto, setFiles: setTerracePhoto, max: 1 },
    ...(subsidyCheque ? [{ key: "paymentAgreement", label: "Payment Agreement", required: true, files: agreement, setFiles: setAgreement, max: 1 }] : []),
    { key: "ownership", label: "Ownership Doc / Salary Slip", required: false, files: ownership, setFiles: setOwnership, max: 3 },
  ];
  // Payment Agreement goes right after the cheques, then the geotag photo and the Ownership Doc.
  fileRows.sort((a, b) => (a.key === "paymentAgreement" ? -1 : b.key === "paymentAgreement" ? 1 : 0));
  const requiredFileRows = fileRows.filter((r) => r.required);
  const totalDocs = activeDocs.length + requiredFileRows.length;
  const uploaded = activeDocs.filter(([k]) => docs[k].files.length > 0).length + requiredFileRows.filter((r) => r.files.length > 0).length;
  const returnsDirectlyToSource = Boolean(documentIssueReturnStep(row.issue));

  const set = (k, patch) => setDocs((current) => ({ ...current, [k]: { ...current[k], ...patch } }));
  const trackAadhaarUpload = (uploading) => setAadhaarUploads((count) => count + (uploading ? 1 : -1));

  // Where a file sent on WhatsApp can go: the same rows, with the same limits, as an upload.
  const targets = [
    ...activeDocs.flatMap(([k, label]) => (k === "aadhaar" ? [[k, `${label} (front)`], ["aadhaarBack", `${label} (back)`]] : [[k, label]])),
    ...fileRows.map((r) => [r.key, r.label]),
  ];
  const addFile = (key, file) => {
    if (key === "aadhaarBack") return setAadhaarBackFiles([file]);
    const row_ = fileRows.find((r) => r.key === key);
    if (row_) return row_.setFiles((files) => [...files, file].slice(-row_.max));
    set(key, { files: [file] });
  };

  // Put the customer's name in every document field (keeps uploaded files).
  const fillSameName = () =>
    setDocs({
      ...docs, // documents of other payment modes keep their state
      ...Object.fromEntries(activeDocs.map(([k]) => [k, { ...docs[k], name: row.customerName }])),
    });

  async function submit(e) {
    e.preventDefault();
    setErr("");
    if (aadhaarUploads > 0) return setErr("Wait for the Aadhaar upload to finish");
    if (copying) return setErr("Wait for the WhatsApp file to be added");
    if (!/^\d{6,15}$/.test(bpSc.replace(/\s+/g, ""))) return setErr("Enter the BP SC Number (digits only)");
    // A new or changed number follows the state: Odisha 12 digits, Chhattisgarh 10 digits.
    const need = { Odisha: 12, Chhattisgarh: 10 }[row.state];
    const typed = bpSc.replace(/\s+/g, "");
    if (need && typed !== (row.bpScNumber ?? "") && typed.length !== need) return setErr(`BP SC Number must be ${need} digits for ${row.state}`);
    const missing = activeDocs.find(([k]) => nameState(k) === "empty");
    if (missing) return setErr(`Enter the name on the ${missing[1]}`);
    const missingFile = activeDocs.find(([k]) => docs[k].files.length === 0);
    if (missingFile) return setErr(missingFile[0] === "aadhaar" ? "Upload the Aadhaar Card front side" : `Upload the received ${missingFile[1]}`);
    if (terracePhoto.length === 0) return setErr("Upload the Terrace geotag photo");
    if (subsidyCheque && agreement.length === 0) return setErr("Upload the Payment Agreement image");
    if (extraCashAllowed && additionalCash && !(Number(additionalCash) > 0)) return setErr("Enter the Additional Cash Receipt amount, or leave it empty");
    if (extraCashAllowed && Number(additionalCash) > Number(pricing.price)) return setErr("The Additional Cash Receipt cannot be more than the system price");
    if (!receivedThrough) return setErr("Select how the documents were received");
    if (!receivedDate) return setErr("Select the received date");
    if (!systemType) return setErr("Select Tata or Non-Tata system type");
    if (!(Number(pricing.kw || known.kw) > 0)) return setErr("Enter the system size in kW");
    if (!(Number(pricing.price) > 0)) return setErr("Enter the system price");
    setSaving(true);
    const msg = await onSubmit({
      ...Object.fromEntries(activeDocs.map(([k]) => [k, docs[k]])),
      aadhaar: { ...docs.aadhaar, files: [...docs.aadhaar.files, ...aadhaarBackFiles] },
      bpScNumber: bpSc.replace(/\s+/g, ""),
      remark,
      receivedThrough,
      receivedDate,
      systemType,
      paymentMode,
      additionalCash: extraCashAllowed && Number(additionalCash) > 0 ? Number(additionalCash) : 0,
      terracePhotoFiles: terracePhoto,
      ...(subsidyCheque ? { paymentAgreementFiles: agreement } : {}),
      ownershipFiles: ownership,
      pricing: { ...pricing, kw: pricing.kw || known.kw, productCode: pricing.productCode || known.productCode, panelBrand: pricing.panelBrand || known.panelBrand, gridType: known.gridType || pricing.gridType },
    });
    setSaving(false);
    if (msg) setErr(msg);
  }

  const card = "rounded-xl border border-slate-200 bg-white p-4";
  const cardTitle = "mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400";

  return (
    <form onSubmit={submit} className="space-y-4 [&_.field]:h-9 [&_.field]:text-[13px] [&_textarea.field]:h-auto [&_label>span:first-child]:mb-1 [&_label>span:first-child]:whitespace-nowrap [&_label>span:first-child]:text-xs">
      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1 [&>div]:mb-0">
          <CaseSummary row={row} hide={["Product Code"]} />
        </div>
        <QuoteButton row={row} />
      </div>

      {sentBack && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="font-semibold">Sent back from Document Verification: {sentBack.correctionType || "correction required"}</div>
          <div className="mt-1">{sentBack.correctionReason}</div>
          {sentBack.correctionDocuments?.length > 0 && <div className="mt-1 text-xs text-amber-800">Upload the corrected file for: <b>{sentBack.correctionDocuments.join(", ")}</b>. These rows are marked below.</div>}
          {sentBack.remark && <div className="mt-1 text-xs text-amber-800">Verifier remark: {sentBack.remark}</div>}
          <div className="mt-1 text-xs text-amber-700">By {sentBack.submittedBy || "-"} · After you submit, the case returns to Document Verification.</div>
        </div>
      )}

      <div className={`rounded-xl border p-4 ${bpSc.trim() ? "border-slate-200 bg-slate-50" : "border-amber-200 bg-amber-50/60"}`}>
        {/* Suggestions from the imported consumer data (Leads > Import), same as the Lead form; picking one fills only the number. */}
        <BpScField required optional={false} disabled={readOnly} className="field bg-white font-mono" placeholder="Enter the BP SC Number received from the customer" value={bpSc} onChange={(value) => setBpSc(value.replace(/[^\d\s]/g, ""))} onPick={(consumer) => setBpSc(consumer.bpScNumber)} />
        <span className="mt-1.5 block text-xs text-slate-500">Required. A lead may not have it yet, so it is confirmed here and saved on the case when you submit.</span>
      </div>

      {row.issue?.open && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <div className="font-semibold">Issue reported from {row.issue.fromLabel}: {row.issue.type}</div>
          <div className="mt-1">{row.issue.description}</div>
          <div className="mt-1 text-xs text-rose-600">By {row.issue.reportedBy} · {new Date(row.issue.reportedAt).toLocaleString("en-IN")}</div>
          {row.issue.files?.length > 0 && (
            <div className="mt-1 flex flex-wrap gap-3 text-xs">
              {row.issue.files.map((f) => (
                <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="font-semibold underline">{f.name}</a>
              ))}
            </div>
          )}
          <div className="mt-1 text-xs">
            <a href={`/issues-problems?q=${encodeURIComponent(row.id)}`} target="_blank" rel="noreferrer" className="font-semibold underline">Open in Issues &amp; Problems</a>
          </div>
          <div className="mt-1 text-xs">
            {returnsDirectlyToSource
              ? `Fix it here; once the documents are submitted, the case returns directly to ${STAGE_LABEL[row.issue.fromStep]}.`
              : `Fix it here; the case then goes to Document Verification and returns to ${STAGE_LABEL[row.issue.fromStep]} once verified.`}
          </div>
        </div>
      )}

      <LeadDetails row={row} pick={pick} />
      <DocumentPricing value={pricing} onChange={setPricing} known={known} readOnly={readOnly} />

      <section className={card}>
        <div className={cardTitle}>Received details</div>
        <fieldset disabled={readOnly} className="grid gap-3 sm:grid-cols-3">
          <label className="block">
            <Label required>Received Through</Label>
            <DropSelect className="field" variant="dropdown" value={receivedThrough} onChange={(e) => setReceivedThrough(e.target.value)}>
              <option value="">Select</option>
              {["WhatsApp", "Email", "Physical / Courier", "Field visit"].map((m) => (
                <option key={m}>{m}</option>
              ))}
            </DropSelect>
          </label>
          <label className="block">
            <Label required>Received Date</Label>
            <input className="field" type="date" value={receivedDate} onChange={(e) => setReceivedDate(e.target.value)} />
          </label>
          <label className="block">
            <Label required>System Type</Label>
            <DropSelect className="field" value={systemType} onChange={(event) => setSystemType(event.target.value)}>
              <option value="">Select</option>
              <option value="Tata">Tata</option>
              <option value="Non-Tata">Non-Tata</option>
            </DropSelect>
          </label>
          <label className="block">
            <Label>Payment Mode</Label>
            <DropSelect className="field" value={paymentMode} onChange={(event) => setPaymentMode(event.target.value)}>
              <option value="">Select</option>
              {(row.state === "Odisha" ? ["Cash", "Loan", "Subsidy Cheque"] : ["Cash", "Loan"]).map((m) => (
                <option key={m}>{m}</option>
              ))}
            </DropSelect>
            {row.state !== "Odisha" && <span className="mt-1 block truncate text-[11px] text-slate-400" title="Subsidy Cheque is for Odisha cases only">Subsidy Cheque: Odisha only</span>}
          </label>
          {extraCashAllowed && (
            <label className="block">
              <Label>Additional Cash Receipt ₹ <span className="font-normal text-slate-400">(optional)</span></Label>
              <input className="field" type="number" min={0} value={additionalCash} placeholder="Cash amount" onChange={(event) => setAdditionalCash(event.target.value)} />
              <span className="mt-1 block truncate text-[11px] text-slate-400" title="Cash received on top of the loan, for example a loan of ₹2,00,000 and the rest in cash">Cash on top of the loan, e.g. loan ₹2,00,000 + rest cash</span>
            </label>
          )}
        </fieldset>
      </section>

      {!readOnly && <WhatsAppFiles caseId={row.id} targets={targets} onAdd={addFile} onBusy={setCopying} />}

      <section className={card}>
        <div className="mb-2.5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Documents</div>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload each document and write the name printed on it (it should match <b className="text-slate-800">{row.customerName}</b>). The check is done at Document Verification.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${uploaded === totalDocs ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{uploaded} of {totalDocs} uploaded</span>
            {!readOnly && (
              <button
                type="button"
                onClick={fillSameName}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-brand px-3 text-sm font-semibold text-brand-dark transition hover:bg-brand-50"
              >
                <Copy size={15} /> Fill same name in all
              </button>
            )}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-slate-200">
          <div className="hidden grid-cols-[190px_minmax(0,1fr)_minmax(0,1.1fr)] gap-4 bg-slate-50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500 lg:grid">
            <span>Document</span>
            <span>Name on document</span>
            <span>File</span>
          </div>
          {activeDocs.map(([k, label]) => {
            const s = nameState(k);
            const has = docs[k].files.length > 0;
            const flag = flagged(k);
            return (
              <div
                key={k}
                className={`grid items-center gap-3 border-t border-slate-100 px-4 py-2.5 lg:grid-cols-[190px_minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-4 ${flag ? "bg-amber-50/60" : ""}`}
              >
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${flag ? "bg-amber-100 text-amber-700" : has ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>
                    {flag ? <XCircle size={15} /> : has ? <CheckCircle2 size={15} /> : <FileCheck2 size={15} />}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold text-slate-800">{label}<span className="text-rose-500"> *</span></div>
                    <div className={`text-[11px] font-medium ${flag ? "text-amber-700" : has ? "text-emerald-600" : "text-slate-400"}`}>
                      {flag ? "Upload the corrected file" : has ? "Uploaded" : "Not uploaded"}
                    </div>
                  </div>
                </div>
                <div className="min-w-0">
                  <input
                    className={`field ${s === "mismatch" ? "border-amber-300" : ""}`}
                    disabled={readOnly}
                    placeholder="Name as printed"
                    aria-label={`Name on ${label}`}
                    value={docs[k].name}
                    onChange={(e) => set(k, { name: e.target.value })}
                  />
                  {s === "mismatch" && <div className="mt-1 text-[11px] font-medium text-amber-700">Different from the customer name; Document Verification will check it.</div>}
                </div>
                {k === "aadhaar" ? (
                  <div className="grid min-w-0 grid-cols-2 gap-2">
                    <div className="min-w-0" role="group" aria-label="Aadhaar Card Front (required)">
                      <Label required>Front</Label>
                      <FileUpload files={docs.aadhaar.files} onChange={(files) => set("aadhaar", { files })} onUploadingChange={trackAadhaarUpload} readOnly={readOnly || saving} compact showDownload keepOriginal folder="Documents" />
                    </div>
                    <div className="min-w-0" role="group" aria-label="Aadhaar Card Back (optional)">
                      <Label>Back</Label>
                      <FileUpload files={aadhaarBackFiles} onChange={setAadhaarBackFiles} onUploadingChange={trackAadhaarUpload} readOnly={readOnly || saving} compact showDownload keepOriginal folder="Documents" />
                    </div>
                  </div>
                ) : (
                  <FileUpload files={docs[k].files} onChange={(files) => set(k, { files })} max={1} readOnly={readOnly} compact showDownload keepOriginal folder="Documents" />
                )}
              </div>
            );
          })}
          {fileRows.map((r) => (
            <div key={r.key} className="grid items-center gap-3 border-t border-slate-100 px-4 py-2.5 lg:grid-cols-[190px_minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-4">
              <div className="flex items-center gap-2.5">
                <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${r.files.length ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-400"}`}>
                  {r.files.length ? <CheckCircle2 size={15} /> : <FileCheck2 size={15} />}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-slate-800">{r.label}{r.required && <span className="text-rose-500"> *</span>}</div>
                  <div className={`text-[11px] font-medium ${r.files.length ? "text-emerald-600" : "text-slate-400"}`}>{r.files.length ? "Uploaded" : r.required ? "Not uploaded" : "Optional"}</div>
                </div>
              </div>
              <div className="min-w-0 text-xs text-slate-400">{r.key === "terracePhoto" ? "Photo only. Required for Chhattisgarh and Odisha." : r.key === "paymentAgreement" ? "Image only (Subsidy Cheque)." : "File only."}</div>
              <FileUpload files={r.files} onChange={r.setFiles} max={r.max} readOnly={readOnly} compact showDownload keepOriginal folder="Documents" />
            </div>
          ))}
        </div>
      </section>

      <fieldset disabled={readOnly}>
        <label className="block">
          <Label>Remark</Label>
          <textarea className="field min-h-20 resize-y" maxLength={1000} placeholder="Optional: anything the next team should know about these documents" value={remark} onChange={(event) => setRemark(event.target.value)} />
        </label>
      </fieldset>

      {!readOnly && (
        <div className={`rounded-lg px-4 py-3 text-sm ${uploaded === totalDocs ? "bg-emerald-50 text-emerald-800" : "bg-slate-50 text-slate-500"}`}>
          {uploaded === totalDocs
            ? returnsDirectlyToSource
              ? `All documents are uploaded. This case will return to ${STAGE_LABEL[row.issue.fromStep]}.`
              : "All documents are uploaded. This case will move to Document Verification."
            : "Upload each received document, the Terrace geotag photo and (Subsidy Cheque) the Payment Agreement, and write the printed name on each document."}
        </div>
      )}

      <FormActions
        readOnly={readOnly}
        onCancel={onCancel}
        saving={saving}
        error={err}
        submitLabel={returnsDirectlyToSource ? `Submit & return to ${STAGE_LABEL[row.issue.fromStep]}` : "Submit"}
      />
    </form>
  );
}

const money = (value) => (Number(value) > 0 ? `₹${Number(value).toLocaleString("en-IN")}` : "");

// The details filled at Lead, shown for reference. The price is set below.
function LeadDetails({ row, pick }) {
  const kw = pick("kwWanted");
  const items = [
    ["Requirement", kw ? `${kw} kW` : ""],
    ["Brand", pick("brand") || pick("quotationPanelBrand")],
    ["Connection Type", pick("connectionType")],
    ["Product Type", pick("productInterested")],
    ["Pricing", pick("pricing")],
    ["Payment Mode (lead)", pick("paymentMode") || pick("preferredPaymentMode")],
    ["Lead Source", pick("leadSource") ?? pick("source")],
    ["Dealer", pick("dealer")],
    ["Liaisoning", pick("liaisoning")],
    ["Branch / Route", [pick("branch"), pick("route")].filter(Boolean).join(" / ")],
    ["Mobile", pick("mobile")],
    ["Email", pick("email")],
    ["State", pick("state")],
    ["Remark", pick("remark")],
  ];
  return (
    <details className="group rounded-xl border border-slate-200 bg-slate-50/60" open>
      <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
        Lead details
        <ChevronDown size={15} className="transition group-open:rotate-180" />
      </summary>
      <div className="grid gap-x-6 gap-y-3 border-t border-slate-200 px-4 py-3 sm:grid-cols-3 lg:grid-cols-4">
        {items.filter(([, value]) => value).map(([label, value]) => (
          <div key={label} className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</div>
            <div className="mt-0.5 truncate text-sm font-semibold text-slate-800" title={value}>{value}</div>
          </div>
        ))}
      </div>
    </details>
  );
}
