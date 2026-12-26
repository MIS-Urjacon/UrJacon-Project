"use client";
import { useEffect, useState } from "react";
import { MessageCircle, MessageSquare, Paperclip, Pencil, Phone, Trash2 } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { Pill } from "@/components/ui";
import { STEPS } from "@/lib/steps";
import { STEP_PAGE } from "@/lib/access";

// A case's journey as one simple list: a line on top saying where the case is now, then everything that happened, newest first. Read-only (data from GET /api/case-timeline?case=, see lib/caseTimeline.js). Used by the Journey tab of the
// Details popup, by the top-bar search and by the /case-timeline page (showCard adds the case's details card).
const TZ = "Asia/Kolkata";
const fmt = (iso) => new Intl.DateTimeFormat("en-IN", { timeZone: TZ, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(iso));
function span(ms) {
  const m = Math.round(ms / 60000);
  if (m < 1) return "under 1 min";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}
const money = (n) => (n ? `₹${Number(n).toLocaleString("en-IN")}` : "—");
// Each entry shows the same icon as its page in the sidebar (Login PMSG, Survey List, ...); side notes use the icon of Assign Work /
// Issues & Problems / Leads / Quotation, and WhatsApp / calls their own. Colours (.jt-* in app/globals.css) follow the light / dark theme.
const slugIcon = (slug) => STEPS.find((s) => s.slug === slug)?.icon;
const KIND_SLUG = { lead: "leads", quotation: "quotation", assign: "assign-work", issue: "issues-problems", case: "document-receive" };
function iconOf(e) {
  if (e.kind === "whatsapp") return MessageCircle;
  if (e.kind === "call") return Phone;
  if (e.kind === "comment") return MessageSquare;
  if (e.kind === "step") return slugIcon(STEP_PAGE[e.step]) ?? slugIcon("document-receive");
  return slugIcon(KIND_SLUG[e.kind]) ?? slugIcon("document-receive");
}

// Styles of the journey. Kept here (not in app/globals.css) so they always travel with the component: a server that still serves an old
// stylesheet cannot leave the cards unstyled. Light colours first, dark ones (html.dark) right below.
const JOURNEY_CSS = `
/* ---- Case journey (components/CaseJourney.js): centre line, round-cornered cards alternating left / right, one colour per tone.
   Light colours here, dark ones right below (html.dark), so the card, line and text follow the theme. */
.jt { --jt-line: #cbd5e1; --jt-card: #ffffff; --jt-title: #1b2430; --jt-sub: #64748b; --jt-text: #475569; }
.jt-green { --c: #10b981; } .jt-amber { --c: #f59e0b; } .jt-red { --c: #f43f5e; } .jt-blue { --c: #0ea5e9; } .jt-slate { --c: #94a3b8; }
.jt-spine { width: 0; border-left: 2px dotted var(--jt-line); }
.jt-cap { z-index: 1; width: 14px; height: 14px; justify-self: center; border-radius: 9999px; border: 3px solid var(--jt-line); background: var(--jt-card); }
.jt-node { z-index: 1; width: 16px; height: 16px; border-radius: 9999px; border: 3px solid var(--c); background: var(--jt-card); }
.jt-wrap { position: relative; }
.jt-link { position: absolute; top: 50%; left: 0; width: 16px; border-top: 2px dotted var(--c); }
@media (min-width: 640px) { .jt-link-left { left: auto; right: 0; } }
.jt-card { display: flex; align-items: flex-start; gap: 10px; border: 1.5px solid var(--c); border-radius: 26px; background: var(--jt-card); padding: 9px 16px 9px 10px; }
.jt-quiet { border-style: dashed; }
.jt-icon { display: inline-flex; width: 34px; height: 34px; flex: none; align-items: center; justify-content: center; border-radius: 9999px; background: var(--c); color: #fff; }
.jt-title { font-size: 13px; font-weight: 600; line-height: 1.3; color: var(--jt-title); }
.jt-meta { margin-top: 2px; font-size: 11px; color: var(--jt-sub); }
.jt-detail { margin-top: 4px; font-size: 12px; line-height: 1.4; color: var(--jt-text); overflow-wrap: anywhere; }
@media screen {
  html.dark .jt { --jt-line: #3a4655; --jt-card: #161c24; --jt-title: #eef1f5; --jt-sub: #96a3b3; --jt-text: #c6cfd9; }
  html.dark .jt-green { --c: #34d399; } html.dark .jt-amber { --c: #fbbf24; } html.dark .jt-red { --c: #fb7185; }
  html.dark .jt-blue { --c: #38bdf8; } html.dark .jt-slate { --c: #7d8a9a; }
  html.dark .jt-icon { color: #0e1319; }
}
`;

// The comments of this case have been read: the table dot and the bell count clear.
export const markSeen = (caseId) => fetch("/api/case-comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "seen", caseId }) })
  .then(() => window.dispatchEvent(new Event("comments-seen"))).catch(() => {});

// Write a comment (text + up to 5 files) or edit one (`edit` = the journey entry). Anyone who can see the case may comment.
export function CommentBox({ caseId, edit, onDone, onCancel }) {
  const [text, setText] = useState(edit?.detail ?? "");
  const [files, setFiles] = useState(edit?.files ?? []);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [focused, setFocused] = useState(false);
  const expanded = !!edit || focused || text.trim() !== "" || files.length > 0 || !!err;
  async function save() {
    if (!text.trim()) { setErr("Write a comment first"); return; }
    setBusy(true); setErr("");
    const r = await fetch("/api/case-comments", {
      method: edit ? "PUT" : "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(edit ? { id: edit.commentId, body: text, files } : { caseId, body: text, files }),
    }).catch(() => null);
    const j = r ? await r.json().catch(() => ({})) : {};
    setBusy(false);
    if (!r || !r.ok) { setErr(j.error || "Could not save the comment"); return; }
    setText(""); setFiles([]);
    onDone();
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
      <textarea value={text} onChange={(e) => setText(e.target.value)} onFocus={() => setFocused(true)} maxLength={2000} rows={expanded ? 2 : 1}
        placeholder="Write a comment on this case..." className="field !h-auto w-full resize-none py-1.5 text-sm" />
      {expanded && (
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <FileUpload compact files={files} onChange={setFiles} onUploadingChange={setUploading} max={5} folder="Others" />
          <div className="ml-auto flex items-center gap-2">
            {err && <span className="text-xs text-rose-600">{err}</span>}
            {onCancel && <button type="button" onClick={onCancel} className="rounded-lg px-3 py-1 text-sm text-slate-500 hover:bg-slate-100">Cancel</button>}
            <button type="button" disabled={busy || uploading || !text.trim()} onClick={save}
              className="rounded-lg bg-brand-dark px-3 py-1 text-sm font-medium text-white disabled:opacity-50">{busy ? "Saving..." : edit ? "Save" : "Post"}</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function CaseJourney({ caseId, showCard = false, scroll = !showCard }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    if (!caseId) return;
    const controller = new AbortController();
    if (reload === 0) setData(null); // eslint-disable-line react-hooks/set-state-in-effect -- a new case starts a new request (a reload after a comment keeps the list)
    setError("");
    fetch(`/api/case-timeline?case=${encodeURIComponent(caseId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `Could not load the case (error ${r.status})`);
        setData(j);
        if (j.events?.some((e) => e.kind === "comment")) markSeen(caseId);
      })
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
  }, [caseId, reload]);

  if (error) return <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>;
  if (!data) return <div className="py-12 text-center text-sm text-slate-400">Loading...</div>;

  // Where the case is now: the page it is waiting at, and for how long.
  const waiting = data.steps.find((s) => s.state === "pending" && s.step === data.case.stage);
  const done = data.steps.filter((s) => s.state === "done").length;

  return (
    <div className="space-y-3">
      <style>{JOURNEY_CSS}</style>
      {showCard && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-semibold text-slate-900">{data.case.customerName}</h2>
            <span className="font-mono text-sm text-slate-500">{data.case.id}</span>
            {data.case.paymentMode && <Pill color="gray">{data.case.paymentMode}</Pill>}
          </div>
          <dl className="mt-4 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["BP SC Number", data.case.bpScNumber, true], ["Mobile", data.case.mobile], ["Village", data.case.village], ["State", data.case.state],
              ["Branch", data.case.branch], ["Dealer", data.case.dealer], ["Route", data.case.route], ["Product Code", data.case.productCode, true],
              ["Deal amount", money(data.case.dealAmount)], ["System size", data.case.kwWanted ? `${data.case.kwWanted} kW` : ""],
              ["Assigned to", data.case.assignedTo], ["Case started", data.case.createdAt ? fmt(data.case.createdAt) : ""],
            ].map(([label, value, mono]) => (
              <div key={label}>
                <dt className="text-xs text-slate-400">{label}</dt>
                <dd className={`mt-0.5 text-slate-800 ${mono ? "font-mono" : ""}`}>{value || <span className="text-slate-300">—</span>}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <span className="text-xs text-slate-500">Right now</span>
        <span className="font-semibold text-slate-900">{data.case.stageLabel}</span>
        {waiting && <span className="text-slate-500">· waiting {span(waiting.ms)}</span>}
        {data.case.stage === "done" && <Pill color="green">Completed</Pill>}
        <span className="ml-auto text-xs text-slate-400">{done} step{done === 1 ? "" : "s"} done</span>
      </div>

      <CommentBox caseId={caseId} onDone={() => setReload((n) => n + 1)} />

      {data.events.length === 0 ? (
        <div className="py-8 text-center text-sm text-slate-400">Nothing has happened on this case yet.</div>
      ) : (
        <div className={scroll ? "max-h-[60vh] overflow-y-auto overscroll-contain px-1 py-2" : "px-1 py-2"}>
          <ol className="jt relative">
            <span aria-hidden className="jt-spine absolute bottom-3 left-[14px] top-3 sm:left-1/2 sm:-translate-x-1/2" />
            <li aria-hidden className="relative grid grid-cols-[28px_1fr] sm:grid-cols-[1fr_28px_1fr]">
              <span className="jt-cap col-start-1 row-start-1 sm:col-start-2" />
            </li>
            {data.events.map((e, i) => {
              const Icon = iconOf(e);
              const right = i % 2 === 0; // cards alternate: right, left, right ...
              const quiet = e.kind === "whatsapp" || e.kind === "call" || e.kind === "assign";
              return (
                <li key={i} className={`relative grid grid-cols-[28px_1fr] items-center sm:grid-cols-[1fr_28px_1fr] jt-${e.tone ?? "slate"} ${i ? "mt-3 sm:-mt-1" : "mt-2"}`}>
                  <span className="jt-node col-start-1 row-start-1 justify-self-center sm:col-start-2" />
                  <div className={`jt-wrap row-start-1 col-start-2 py-1 pl-4 ${right ? "sm:col-start-3" : "sm:col-start-1 sm:pl-0 sm:pr-4"}`}>
                    <span className={`jt-link ${right ? "" : "jt-link-left"}`} />
                    {e.kind === "comment" && editing === e.commentId ? (
                      <CommentBox caseId={caseId} edit={e} onDone={() => { setEditing(null); setReload((n) => n + 1); }} onCancel={() => setEditing(null)} />
                    ) : (
                    <div className={`jt-card ${quiet ? "jt-quiet" : ""}`}>
                      <span className="jt-icon"><Icon size={16} strokeWidth={2} /></span>
                      <div className="min-w-0">
                        <div className="jt-title">{e.title}</div>
                        <div className="jt-meta">
                          {fmt(e.at)}{e.by ? ` · ${e.by}` : ""}{e.edited ? " · edited" : ""}
                          {e.kind === "step" && e.state === "done" && e.ms >= 60000 ? ` · took ${span(e.ms)}` : ""}
                        </div>
                        {e.detail && <div className="jt-detail">{e.detail}</div>}
                        {e.files?.length > 0 && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {e.files.map((f, k) => (
                              <a key={k} href={f.url} target="_blank" rel="noreferrer" className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-slate-200 px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50">
                                <Paperclip size={11} /><span className="truncate">{f.name || "File"}</span>
                              </a>
                            ))}
                          </div>
                        )}
                        {e.kind === "comment" && e.canEdit && (
                          <div className="mt-1 flex gap-3 text-xs text-slate-400">
                            <button type="button" onClick={() => setEditing(e.commentId)} className="inline-flex items-center gap-1 hover:text-slate-700"><Pencil size={11} />Edit</button>
                            <button type="button" onClick={async () => {
                              if (!confirm("Delete this comment?")) return;
                              await fetch(`/api/case-comments?id=${e.commentId}`, { method: "DELETE" });
                              setReload((n) => n + 1);
                            }} className="inline-flex items-center gap-1 hover:text-rose-600"><Trash2 size={11} />Delete</button>
                          </div>
                        )}
                        {e.url && <a href={e.url} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs font-medium text-brand-dark hover:underline">Open PDF</a>}
                      </div>
                    </div>
                    )}
                  </div>
                </li>
              );
            })}
            <li aria-hidden className="relative mt-3 grid grid-cols-[28px_1fr] sm:grid-cols-[1fr_28px_1fr]">
              <span className="jt-cap col-start-1 row-start-1 sm:col-start-2" />
            </li>
          </ol>
        </div>
      )}
    </div>
  );
}
