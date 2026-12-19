"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ExternalLink, FileImage, FileText } from "lucide-react";
import { Pill } from "@/components/ui";
import { useMe } from "@/lib/useMe";
import { canAccessPage } from "@/lib/access";

// Issues & Problems > popup: the data needed to fix the issue, chosen from what the issue is about. A document problem
// shows the customer's documents (name on each, Proper / Correction Required, the files), a login problem shows the
// Login PMSG result (application no., hold reason, retry date); the case details are always shown. Each section has a
// button to the page where it is fixed. Data comes from GET /api/issue-tracker/[id]/context (nothing is loaded for an issue
// that has no case).
const DOCUMENT = /document|aadhaar|aadhar|\bpan\b|passbook|bijli|bill|name|mismatch|correction|photo|geotag|owner/i;
const LOGIN = /login|pmsg|otp|application|portal|retry|hold/i;

export function issueKinds(row) {
  const text = `${row.issue ?? ""} ${row.remarks ?? ""}`;
  return {
    documents: row.issueType === "Fix document" || ["documentReceive", "nameCheck"].includes(row.pageKey) || DOCUMENT.test(text),
    login: row.pageKey === "login" || LOGIN.test(text),
  };
}

const Item = ({ label, value }) => (
  <div className="min-w-0">
    <div className="text-xs text-slate-400">{label}</div>
    <div className="mt-0.5 truncate text-sm font-medium text-slate-800" title={typeof value === "string" ? value : undefined}>{value || <span className="font-normal text-slate-300">—</span>}</div>
  </div>
);

function Section({ title, hint, fix, children }) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-4 py-2.5">
        <div>
          <div className="text-sm font-semibold text-slate-700">{title}</div>
          {hint && <div className="text-xs text-slate-400">{hint}</div>}
        </div>
        {fix}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

function FixLink({ href, label, allowed }) {
  if (!allowed) return <span className="text-xs text-slate-400">Fixed by the {label} team</span>;
  return (
    <Link href={href} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-brand/40 bg-white px-3 text-xs font-semibold text-brand-dark transition hover:bg-brand-50">
      <ExternalLink size={13} /> Fix at {label}
    </Link>
  );
}

const STATUS_COLOR = { Proper: "green", "Correction Required": "red" };
const day = (value) => (value ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "");

export default function IssueContext({ row }) {
  const me = useMe();
  const [data, setData] = useState(null); // null = loading, { case: null } = no case
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!row.caseId) return undefined;
    const controller = new AbortController();
    fetch(`/api/issue-tracker/${row.id}/context`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then(setData)
      .catch((error) => { if (error?.name !== "AbortError") setFailed(true); });
    return () => controller.abort();
  }, [row.id, row.caseId]);

  if (!row.caseId) return <p className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-500">This is a customer issue with no case in the system, so there is no case data to show.</p>;
  if (failed) return <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">The case data could not be loaded.</p>;
  if (!data) return <div className="skeleton h-24 w-full" />;
  if (!data.case) return null;

  const kind = issueKinds(row);
  const c = data.case;
  const documents = data.documents ?? [];
  const login = data.login;
  return (
    <div className="space-y-4">
      <Section title="Case details" hint={`Case ${c.id} is now at ${c.stageLabel}`}>
        <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <Item label="Customer" value={c.customerName} />
          <Item label="Mobile" value={c.mobile} />
          <Item label="BP SC Number" value={c.bpScNumber} />
          <Item label="State" value={c.state} />
          <Item label="Village" value={c.village} />
          <Item label="Branch" value={c.branch} />
          <Item label="Dealer" value={c.dealer} />
          <Item label="Payment mode" value={c.paymentMode} />
        </div>
      </Section>

      {kind.documents && (
        <Section
          title="Documents"
          hint={data.received ? `Received ${day(data.received.receivedDate)} through ${data.received.receivedThrough || "-"}${data.received.systemType ? ` · ${data.received.systemType}` : ""}` : "No documents received yet"}
          fix={<FixLink href="/document-receive" label="Document Receive" allowed={canAccessPage(me, "document-receive")} />}
        >
          <ul className="divide-y divide-slate-100">
            {documents.map((d) => (
              <li key={d.key} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 first:pt-0 last:pb-0">
                <span className="w-48 shrink-0 text-sm font-medium text-slate-700">{d.label}</span>
                <span className="min-w-0 flex-1 truncate text-sm text-slate-500">{d.name ? `Name: ${d.name}` : "—"}</span>
                {d.status ? <Pill color={STATUS_COLOR[d.status] ?? "gray"}>{d.status}</Pill> : null}
                <span className="inline-flex gap-1">
                  {d.files.length === 0 ? <span className="text-xs text-rose-600">Not uploaded</span> : d.files.map((f) => (
                    <a key={f.url} href={f.url} target="_blank" rel="noreferrer" title={f.name} aria-label={`Open ${f.name}`} className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-slate-50 hover:border-brand">
                      {f.url.endsWith(".pdf") ? <FileText size={14} className="text-slate-400" /> : <FileImage size={14} className="text-slate-400" />}
                    </a>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          {data.received?.correctionType && (
            <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"><b>{data.received.correctionType}:</b> {data.received.correctionReason || "no reason written"}</p>
          )}
        </Section>
      )}

      {kind.login && (
        <Section
          title="Login PMSG"
          hint={login ? `Submitted ${day(login.submittedAt)}${login.submittedBy ? ` by ${login.submittedBy}` : ""}` : "Login PMSG is not done for this case yet"}
          fix={<FixLink href="/login-pmsg" label="Login PMSG" allowed={canAccessPage(me, "login-pmsg")} />}
        >
          {login ? (
            <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
              <Item label="Login check" value={login.loginCheck} />
              <Item label="Application no." value={login.applicationNo} />
              <Item label="Hold reason" value={login.holdReason ? `${login.holdCode} · ${login.holdReason}` : ""} />
              <Item label="Retry date" value={day(login.retryDate)} />
              <div className="col-span-2 sm:col-span-4"><Item label="Remark" value={login.remark} /></div>
            </div>
          ) : <p className="text-sm text-slate-500">No login result is saved for this case.</p>}
        </Section>
      )}
    </div>
  );
}
