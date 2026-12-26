"use client";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { MessageSquare, Paperclip, Pencil, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import { CommentBox, markSeen } from "@/components/CaseJourney";

const fmt = (v) => new Date(v).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

// The comments of one case (opened from a table's Comments column or the bell). `target` = { id, name } or null.
export default function CommentsModal({ target, onClose, onChange }) {
  if (!target) return null;
  return createPortal(
    <Modal open onClose={onClose} title="Comments" subtitle={`${target.name ?? ""} · ${target.id}`} maxWidth="max-w-xl">
      <Thread key={target.id} caseId={target.id} onChange={onChange} />
    </Modal>,
    document.body,
  );
}

function Thread({ caseId, onChange }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/case-comments?caseId=${encodeURIComponent(caseId)}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || "Could not load the comments");
        setList(j);
        await markSeen(caseId);
        onChange?.();
      })
      .catch((e) => { if (e.name !== "AbortError") setError(e.message); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [caseId, version]);

  const changed = () => { setEditing(null); setVersion((n) => n + 1); };
  if (error) return <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>;
  if (!list) return <div className="py-10 text-center text-sm text-slate-400">Loading...</div>;

  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-sm text-slate-400"><MessageSquare size={22} />No comments yet. Write the first one below.</div>
      ) : (
        <ul className="space-y-2">
          {list.map((c) => (
            <li key={c.commentId}>
              {editing === c.commentId ? (
                <CommentBox caseId={caseId} edit={c} onDone={changed} onCancel={() => setEditing(null)} />
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-3">
                  <div className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-semibold text-slate-800">{c.by}</span>
                    <span className="text-[11px] text-slate-400">{fmt(c.at)}{c.edited ? " · edited" : ""}</span>
                  </div>
                  <div className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{c.detail}</div>
                  {c.files.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.files.map((f) => (
                        <a key={f.url} href={f.url} target="_blank" rel="noreferrer" className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-xs text-slate-600 hover:bg-slate-50">
                          <Paperclip size={11} /><span className="truncate">{f.name || "File"}</span>
                        </a>
                      ))}
                    </div>
                  )}
                  {c.canEdit && (
                    <div className="mt-1.5 flex gap-3 text-xs text-slate-400">
                      <button type="button" onClick={() => setEditing(c.commentId)} className="inline-flex items-center gap-1 hover:text-slate-700"><Pencil size={11} />Edit</button>
                      <button type="button" onClick={async () => {
                        if (!confirm("Delete this comment?")) return;
                        await fetch(`/api/case-comments?id=${c.commentId}`, { method: "DELETE" });
                        changed();
                      }} className="inline-flex items-center gap-1 hover:text-rose-600"><Trash2 size={11} />Delete</button>
                    </div>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <CommentBox caseId={caseId} onDone={changed} />
    </div>
  );
}
