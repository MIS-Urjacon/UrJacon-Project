"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import CommentsModal from "@/components/CommentsModal";
import Link from "next/link";
import { Bell } from "lucide-react";
import { useMe } from "@/lib/useMe";
import {
  clearAssignmentUnseen,
  useAssignmentNotifications,
} from "@/lib/shellData";

// The bell in the top bar: new comments on my cases and work assigned to me. A red count shows while there is something unread;
// opening the list marks assignments as read, opening a case's comments marks those as read.
export default function NotificationBell() {
  const me = useMe();
  const data = useAssignmentNotifications(Boolean(me));
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const path = usePathname();
  const [comments, setComments] = useState({ rows: [], unseen: 0 });
  const [commentsFor, setCommentsFor] = useState(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const again = () => setVersion((n) => n + 1);
    window.addEventListener("comments-seen", again);
    return () => window.removeEventListener("comments-seen", again);
  }, []);

  useEffect(() => {
    if (!me) return undefined;
    const controller = new AbortController();
    fetch("/api/case-comments?mine=1", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (j?.rows) setComments(j); })
      .catch(() => {});
    return () => controller.abort();
  }, [me, path, open, version]);
  const unseen = data.unseen + comments.unseen;

  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (!box.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && data.unseen > 0) {
      await fetch("/api/assignments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "seen" }) });
      clearAssignmentUnseen();
    }
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={toggle}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50"
      >
        <Bell size={16} />
        {unseen > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unseen > 9 ? "9+" : unseen}</span>}
      </button>
      {open && (
        <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
          {comments.rows.length > 0 && (
            <>
              <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">Comments</div>
              <div className="max-h-60 overflow-y-auto border-b border-slate-200">
                {comments.rows.map((c) => (
                  <button key={c.id} type="button" onClick={() => { setOpen(false); setCommentsFor({ id: c.caseId, name: c.customerName }); }}
                    className={`block w-full border-b border-slate-50 px-4 py-3 text-left hover:bg-slate-50 ${c.unread ? "bg-brand-50" : ""}`}>
                    <div className="flex items-center gap-2 text-sm text-slate-800">
                      {c.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}
                      <span className="truncate"><b>{c.by}</b> commented on {c.customerName}</span>
                    </div>
                    <div className="mt-0.5 truncate text-xs text-slate-500">{c.body}</div>
                    <div className="mt-0.5 text-[11px] text-slate-400">{c.caseId} · {new Date(c.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</div>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-800">Work assigned to you</div>
          <div className="max-h-60 overflow-y-auto">
            {data.rows.length === 0 && <div className="px-4 py-8 text-center text-sm text-slate-400">Nothing assigned to you yet.</div>}
            {data.rows.map((row) => (
              <Link key={row.id} href={`/${row.page}`} onClick={() => setOpen(false)} className="block border-b border-slate-50 px-4 py-3 hover:bg-slate-50">
                <div className="text-sm font-semibold text-slate-800">{row.customerName || row.recordId}</div>
                <div className="text-xs text-slate-500">{row.pageLabel} · {row.bpScNumber || row.recordId}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">
                  By {row.assignedByName} · {row.assignedOn ? new Date(`${row.assignedOn}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : ""}
                </div>
              </Link>
            ))}
          </div>
          <Link href="/assign-work" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-center text-xs font-semibold text-brand-dark hover:bg-slate-50">View all assignments</Link>
        </div>
      )}
      <CommentsModal target={commentsFor} onClose={() => setCommentsFor(null)} />
    </div>
  );
}
