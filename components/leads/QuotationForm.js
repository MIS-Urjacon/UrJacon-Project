"use client";

import { useDeferredValue, useEffect, useRef, useState } from "react";
import { MessageCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui";
import { Label } from "@/components/steps/shared";
import QuotationSummary from "@/components/leads/QuotationSummary";
import ProposalFrame, { renderProposalHtml } from "@/components/leads/ProposalFrame";
import ProposalBuilder from "@/components/leads/ProposalBuilder";
import { initialProposal, leadFieldsFrom } from "@/lib/proposal/lead";
import { compute } from "@/lib/proposal/engine";
import { defaultPaymentTerms } from "@/lib/quotationFormat";
import { quotationRecords, quotationRevNo } from "@/lib/quotation";

export default function QuotationForm({ row, onComplete, onRefresh, onCancel, readOnly = false, idle = false, revising = false, newQuote = false, walkIn = false }) {
  const [form, setForm] = useState(() => ({
    quotationRevision: 0,
    quotationValidityDays: 15,
    quotationNotes: "Supply and installation of rooftop solar system as per approved site survey and technical specification.",
    quotationPreparedByRole: "Field marketing",
    quotationEntity: "Urjacon",
    quotationSystemType: "rooftop solar",
    ...row,
    quotationEntity: row.quotationEntity || "Urjacon",
    quotationSystemType: row.quotationSystemType || "rooftop solar",
    quotationTerms: row.quotationTerms || defaultPaymentTerms(row.paymentMode),
    quotationPreparedBy: row.quotationPreparedBy || row.dealer || row.agent || "",
    quotationPanelBrand: row.quotationPanelBrand || row.brand || "",
    // Grid type comes from the Product Type chosen on the Lead page.
    quotationGridType: row.quotationGridType || row.productInterested || "",
    documents: { ...(row.documents ?? {}) },
  }));
  // The quotation is the UrjaCon proposal (11 pages): builder answers + two uploaded pictures.
  const [proposal, setProposal] = useState(() => initialProposal(row));
  const preview = useDeferredValue(proposal);
  const frame = useRef(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [revisionReason, setRevisionReason] = useState("");
  // A direct quotation (no BP SC Number): the record is created on Submit, from the customer typed in the proposal.
  const createdId = useRef("");
  const leadId = row.id || createdId.current;
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  // The reference number is made by the system (URJ/Q/26-27/0107): a new quotation asks for the next one. A quotation that
  // already has one (a revision, a quotation being corrected) keeps it.
  useEffect(() => {
    if (readOnly || idle || proposal.state.ref) return undefined;
    const controller = new AbortController();
    fetch("/api/quotation-ref", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data?.ref) setProposal((cur) => (cur.state.ref ? cur : { ...cur, state: { ...cur.state, ref: data.ref } })); })
      .catch(() => {});
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, idle]);

  function validateForSend() {
    const ps = proposal.state;
    if (!ps.ref?.trim()) return "The Ref. No. is not ready yet. Wait a moment and Submit again";
    if (form.paymentMode === "Subsidy Cheque" && (walkIn ? ps.region : form.state) !== "Odisha") return "Subsidy Cheque is only for Odisha. Choose Loan or Cash";
    if (!ps.cust?.trim()) return "Enter the customer name";
    if (!ps.village?.trim()) return "Enter the village";
    // A new client has no lead behind it, so the customer, the mobile number, the address and the product are all needed.
    if (walkIn) {
      if (!/^\+?[0-9][0-9\s-]{7,14}$/.test((ps.phone ?? "").trim())) return "Enter the customer's mobile number";
      if (!ps.addr?.trim()) return "Enter the customer's address";
      if (!ps.prodCode && ps.priceMode !== "total") return "Select the product";
    }
    if (!ps.dcr) return "Select DCR or NDCR";
    const c = compute(ps);
    if (!(c.kw > 0)) return "Enter the system size in kW";
    if (!(c.grand > 0)) return "Enter the quotation price";
    return null;
  }

  async function saveQuotation(mode) {
    setError("");
    setNotice("");
    const validation = mode === "send" ? validateForSend() : null;
    if (validation) return setError(validation);
    if (revising && !revisionReason.trim()) return setError("Enter the reason for this revision");
    setSaving(true);
    const now = new Date().toISOString();
    const who = walkIn ? { customerName: proposal.state.cust.trim(), mobile: (proposal.state.phone ?? "").trim(), address: proposal.state.addr ?? "", state: proposal.state.region ?? "" } : {};
    // Revision: the sent version is archived first (R1, R2, ...), then the corrected one is sent.
    let revision = {};
    if (revising || newQuote) {
      const response = await fetch(`/api/leads/${leadId}/revise-quotation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newQuote ? { kind: "new" } : { reason: revisionReason }),
      });
      const started = await response.json();
      if (!response.ok) { setSaving(false); return setError(started.error ?? "Could not start the quotation revision"); }
      revision = {
        quotationRevision: started.quotationRevision, quotationRevisionReason: started.quotationRevisionReason,
        quotationRevisions: started.quotationRevisions, quotationCreatedAt: started.quotationCreatedAt,
        quotationSentAt: "", quotationSentBy: "", quotationChannel: "",
      };
    }
    const body = JSON.stringify({
      ...form,
      ...revision,
      ...leadFieldsFrom(proposal.state, proposal.media, form),
      ...who,
      village: (proposal.state.village ?? "").trim(), // typed in the builder, saved on the lead
      // Subsidy Cheque is offered for every state in the quotation, but a lead / case keeps it only for Odisha: elsewhere the lead's own mode stays.
      paymentMode: form.paymentMode === "Subsidy Cheque" && (walkIn ? proposal.state.region : form.state) !== "Odisha" ? (walkIn ? "" : row.paymentMode ?? "") : form.paymentMode,
      action: "save",
      quotationStatus: "draft",
      quotationCreatedAt: revision.quotationCreatedAt || form.quotationCreatedAt || now,
    });
    const update = leadId
      ? await fetch(`/api/leads/${leadId}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body })
      : await fetch("/api/leads/quick-quotation", { method: "POST", headers: { "Content-Type": "application/json" }, body });
    const updated = await update.json();
    if (!update.ok) { setSaving(false); return setError(updated.error ?? "Could not save the quotation"); }
    createdId.current = updated.id;
    if (mode === "draft") {
      setSaving(false);
      setForm(updated);
      setNotice(`Quotation draft saved for ${updated.id}.`);
      onRefresh?.();
      return;
    }

    // The server makes the PDF of exactly this document and keeps it in the bucket: History opens that file later, whatever happens to the lead's data.
    let snapshotHtml = "";
    try { snapshotHtml = await renderProposalHtml(proposal); } catch (error) { console.error("sent copy failed", error); setSaving(false); return setError("Could not prepare the PDF of the quotation. Please try again."); }
    const send = await fetch(`/api/leads/${updated.id}/send-quotation`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ snapshotHtml }) });
    const result = await send.json();
    setSaving(false);
    if (!send.ok) return setError(result.error ?? "Could not mark the quotation as sent");
    onComplete(revising
      ? `Revision R${quotationRevNo(result.lead)} of ${result.lead.quotationReference} sent.`
      : `Quotation ${result.lead.quotationReference} sent.`);
  }

  if (readOnly) {
    return <div className="space-y-5"><QuotationSummary quotation={form} title="Latest Quotation" /><SendHistory lead={form} /><RevisionHistory revisions={form.quotationRevisions} currentRevision={form.quotationRevision} /><div className="flex justify-end"><Button variant="ghost" type="button" onClick={onCancel}>Close</Button></div></div>;
  }

  // Subsidy Cheque is for Odisha only (the lead / case rules and the database say the same); Chhattisgarh has Loan and Cash.
  const modeOptions = (walkIn ? proposal.state.region : form.state) === "Odisha" ? ["Loan", "Cash", "Subsidy Cheque"] : ["Loan", "Cash"];
  const changeMode = (mode) => setForm((current) => ({
    ...current,
    paymentMode: mode,
    quotationTerms: !current.quotationTerms?.trim() || current.quotationTerms === defaultPaymentTerms(current.paymentMode) ? defaultPaymentTerms(mode) : current.quotationTerms,
  }));

  return (
    <form onSubmit={(event) => event.preventDefault()} inert={idle} className={`space-y-5 ${idle ? "opacity-60" : ""}`}>
      {newQuote && (
        <div className="rounded-xl border border-sky-200 bg-sky-50 p-4">
          <div className="font-semibold text-sky-900">New quotation for {form.customerName} (Quotation {Number(row.quotationSeries || 1) + 1})</div>
          <p className="mt-1 text-sm text-sky-700">A separate quotation, for example for another kW. Enter its Ref. No., size and price and Submit. The earlier quotation stays in this customer&apos;s records.</p>
        </div>
      )}
      {revising && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="font-semibold text-amber-900">Revising the sent quotation (R{quotationRevNo(form) + 1})</div>
          <p className="mt-1 text-sm text-amber-700">Correct the quotation below and Submit. The current version is kept in revision history; Lead Tracker and every page then show the revised quotation.</p>
          <label className="mt-3 block"><Label required>Revision Reason</Label><input className="field bg-white" value={revisionReason} placeholder="Example: Price changed after customer discussion" onChange={(event) => setRevisionReason(event.target.value)} /></label>
        </div>
      )}

      {/* Same as the Proposal Studio: values on the left, the template on the right. */}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(380px,440px)_minmax(0,1fr)]">
        <ProposalBuilder proposal={proposal} setProposal={setProposal} paymentMode={form.paymentMode ?? ""} modeOptions={modeOptions} onPaymentMode={changeMode} walkIn={walkIn} />

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm xl:sticky xl:top-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3">
            <div className="font-semibold text-slate-800">Proposal preview <span className="ml-1 text-xs font-normal text-slate-400">11 pages, updates as you type</span></div>
            <button type="button" onClick={() => frame.current?.print()} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:border-brand hover:text-brand-dark"><Printer size={14} />Print / Save PDF</button>
          </div>
          <ProposalFrame ref={frame} proposal={preview} height="calc(100vh - 8.5rem)" />
        </section>
      </div>

      {form.source === "Agent" && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm">
          <span className="font-medium text-slate-600">Agent commission (not printed)</span>
          <input className="field w-40 bg-white" type="number" min={0} value={form.commission ?? ""} onChange={(event) => set("commission", event.target.value)} />
        </div>
      )}

      <RevisionHistory revisions={form.quotationRevisions} currentRevision={form.quotationRevision} />

      {notice && <div className="rounded-lg bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">{notice}</div>}

      <div className="flex items-center justify-end gap-3 pt-2">
        {error && <span className="mr-auto text-sm font-medium text-rose-600">{error}</span>}
        <Button variant="ghost" type="button" onClick={onCancel}>Cancel</Button>
        <Button type="button" disabled={saving} onClick={() => saveQuotation("send")}><MessageCircle size={15} />{saving ? "Submitting..." : "Submit"}</Button>
      </div>
    </form>
  );
}



// Every quotation made for this customer (one record per kW / series) and every time it was sent
// (like the interaction history of Lead Tracker).
function SendHistory({ lead }) {
  const records = quotationRecords(lead);
  // The PDF of each send (table quotation_sent): a link, and the kW / price shown are the ones that went out.
  const [copies, setCopies] = useState([]);
  const sentCount = records.reduce((n, record) => n + record.sends.length, 0);
  useEffect(() => {
    if (!lead?.id || !sentCount) return undefined;
    const controller = new AbortController();
    fetch(`/api/quotation-sent?lead=${encodeURIComponent(lead.id)}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => setCopies(Array.isArray(list) ? list : []))
      .catch(() => {});
    return () => controller.abort();
  }, [lead?.id, sentCount]);
  const copyOf = (send) => copies.find((c) => new Date(c.sentAt).getTime() === new Date(send.sentAt).getTime());
  const total = records.reduce((n, record) => n + record.sends.length, 0);
  if (!total) return null;
  const when = (value) => new Date(value).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-700">
        {records.length} {records.length === 1 ? "quotation" : "quotations"} made for this customer · sent {total} {total === 1 ? "time" : "times"}
      </div>
      <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
        {[...records].reverse().map((record) => (
          <div key={record.series} className="px-4 py-3">
            <div className="flex flex-wrap items-baseline gap-x-3 text-sm">
              <span className="font-semibold text-slate-800">Quotation {record.series}</span>
              {record.kw > 0 && <span className="font-semibold text-brand-dark">{record.kw} kW</span>}
              {record.price > 0 && <span className="text-slate-600">₹{record.price.toLocaleString("en-IN")}</span>}
              {record.reference && <span className="font-mono text-xs text-slate-500">{record.reference}</span>}
              <span className="text-xs text-slate-400">sent {record.sends.length} {record.sends.length === 1 ? "time" : "times"}</span>
            </div>
            <ul className="mt-1.5 space-y-1 text-xs text-slate-500">
              {[...record.sends].reverse().map((send, index) => (
                <li key={send.sentAt} className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-slate-700">#{record.sends.length - index} · {send.revisionNo > 0 ? `Revision R${send.revisionNo}` : "Original"}</span>
                  {(copyOf(send)?.kw ?? send.kw) > 0 && <span>{copyOf(send)?.kw ?? send.kw} kW</span>}
                  <span>{when(send.sentAt)}</span>
                  {send.sentBy && <span>by {send.sentBy}</span>}
                  {(copyOf(send)?.price ?? send.price) > 0 && <span className="text-slate-400">· ₹{(copyOf(send)?.price ?? send.price).toLocaleString("en-IN")}</span>}
                  {copyOf(send) && <a href={copyOf(send).pdfUrl} target="_blank" rel="noreferrer" className="font-semibold text-brand-dark hover:underline">PDF</a>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function RevisionHistory({ revisions = [], currentRevision }) {
  const previous = revisions.filter((item) => Number(item.revision) !== Number(currentRevision));
  if (!previous.length) return null;
  return <details className="rounded-xl border border-slate-200 bg-slate-50/70"><summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-slate-700">Previous quotation versions ({previous.length})</summary><div className="space-y-4 border-t border-slate-200 p-4">{[...previous].reverse().map((revision) => <QuotationSummary key={`${revision.revision}-${revision.sentAt}`} quotation={revision} title={`${Number(revision.series) > 1 ? `Quotation ${revision.series} · ` : ""}${(revision.revisionNo ?? revision.revision) > 0 ? `Revision R${revision.revisionNo ?? revision.revision}` : "Original Quotation"}`} printable />)}</div></details>;
}

