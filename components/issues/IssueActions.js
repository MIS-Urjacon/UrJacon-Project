"use client";

import { useState } from "react";
import { MessageCircle, Ban } from "lucide-react";
import { Button } from "@/components/ui";

// Buttons of the Issues & Problems Update popup:
//  - Inform Customer (every issue): MANUAL only. The person reads / edits the message and opens WhatsApp themselves; the send is
//    recorded on the issue. Nothing is ever sent automatically.
//  - Reject Issue (admin / management / the default assignee, any issue except a Revert): closes the issue with a reason, the case is not touched.
//  - Reject Deal (admin / management / the page's default assignee, issues that have a case): the case moves to Lost Deals.
export default function IssueActions({ row, canReject, onRejected, onIssueRejected }) {
  const [panel, setPanel] = useState(""); // "inform" | "reject" | "rejectIssue" | ""
  const [info, setInfo] = useState(null);
  const [message, setMessage] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [informs, setInforms] = useState(row.informs ?? []);

  const issueRejectable = canReject && row.issueType !== "Revert";
  const rejectable = canReject && row.caseId && !["lostDeal", "done"].includes(row.caseStage);

  async function openInform() {
    setPanel("inform");
    setError("");
    if (info) return;
    const res = await fetch(`/api/issue-tracker/${row.id}/inform`, { cache: "no-store" });
    const j = await res.json().catch(() => ({}));
    if (!res.ok) return setError(j.error ?? "Could not load the customer's details");
    setInfo(j);
    setMessage(j.message);
  }

  async function sendInform() {
    setError("");
    setBusy(true);
    // The window is opened first (a click), then filled once the server has recorded the send.
    const tab = info?.auto ? null : window.open("", "_blank");
    const res = await fetch(`/api/issue-tracker/${row.id}/inform`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { tab?.close(); return setError(j.error ?? "Could not record the message"); }
    setInforms(j.informs);
    if (j.sent) tab?.close();
    else if (tab) tab.location.href = j.url; else window.open(j.url, "_blank");
    setPanel("");
  }

  async function reject() {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/issue-tracker/${row.id}/reject-deal`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error ?? "Could not reject the deal");
    onRejected?.();
  }

  async function rejectIssue() {
    setError("");
    setBusy(true);
    const res = await fetch(`/api/issue-tracker/${row.id}/reject-issue`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reason }) });
    const j = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) return setError(j.error ?? "Could not reject the issue");
    onIssueRejected?.();
  }

  const last = informs.at(-1);
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" variant="ghost" onClick={openInform}><MessageCircle size={16} /> Inform Customer</Button>
        {issueRejectable && <Button type="button" variant="ghost" onClick={() => { setPanel("rejectIssue"); setError(""); }}><Ban size={16} /> Reject Issue</Button>}
        {rejectable && <Button type="button" variant="ghost" onClick={() => { setPanel("reject"); setError(""); }}><Ban size={16} /> Reject Deal</Button>}
        {last && <span className="text-xs text-slate-500">Informed {informs.length}× · last by {last.by} on {new Date(last.at).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>}
      </div>
      {panel === "inform" && (
        <div className="space-y-2">
          <div className="text-xs text-slate-500">
            {info ? (info.whatsapp
              ? (info.auto ? `The approved message goes to WhatsApp ${info.mobile} when you press Send. Only the issue line below is yours to edit.` : `WhatsApp ${info.mobile}. Nothing is sent by itself: WhatsApp opens with this message and you press send.`)
              : "This customer has no valid mobile number in the system.") : "Loading..."}
          </div>
          <textarea className="field min-h-[96px] py-2" value={message} maxLength={info?.auto ? 300 : 1000} onChange={(e) => setMessage(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" onClick={sendInform} disabled={busy || !info?.whatsapp || !message.trim()}>{info?.auto ? "Send to customer" : "Open WhatsApp"}</Button>
            <Button type="button" variant="ghost" onClick={() => setPanel("")}>Close</Button>
          </div>
        </div>
      )}
      {panel === "reject" && (
        <div className="space-y-2">
          <div className="text-sm text-slate-600">The case of <b className="font-medium text-slate-800">{row.customerName || row.bpScNumber}</b> leaves the pipeline and moves to Lost Deals. Its open issues close. This cannot be undone from this page.</div>
          <textarea className="field min-h-[72px] py-2" placeholder="Reason for rejecting the deal (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" onClick={reject} disabled={busy || !reason.trim()}>Yes, reject this deal</Button>
            <Button type="button" variant="ghost" onClick={() => setPanel("")}>Cancel</Button>
          </div>
        </div>
      )}
      {panel === "rejectIssue" && (
        <div className="space-y-2">
          <div className="text-sm text-slate-600">This issue is closed and moves to History as rejected. {row.caseId ? "The case itself is not changed." : ""}</div>
          <textarea className="field min-h-[72px] py-2" placeholder="Reason for rejecting the issue (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex gap-2">
            <Button type="button" onClick={rejectIssue} disabled={busy || !reason.trim()}>Yes, reject this issue</Button>
            <Button type="button" variant="ghost" onClick={() => setPanel("")}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <div className="text-sm text-rose-600">{error}</div>}
    </div>
  );
}
