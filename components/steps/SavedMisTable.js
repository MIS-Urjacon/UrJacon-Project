"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Database, Inbox, Search } from "lucide-react";
import { Pill, DateCell } from "@/components/ui";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import * as T from "@/components/tableStyles";
import { STAGE_LABEL } from "@/lib/workflow";
import { STEP_PAGE } from "@/lib/access";
import { DetailsButton, DetailsModal } from "@/components/RowDetails";
import MisStatusHistory from "@/components/steps/MisStatusHistory";

const GROUPS = [["all", "All"], ["in", "In the system"], ["out", "Not in the system"]];
const dash = <span className="text-slate-300">—</span>;

// The page of this system the case is on right now (the MIS status can be ahead of it): a link to that page.
function systemPage(row) {
  if (!row.caseId) return <span className="text-slate-400">Not in the system</span>;
  const label = STAGE_LABEL[row.caseStage] ?? row.caseStage;
  const slug = STEP_PAGE[row.caseStage];
  return slug
    ? <Link href={`/${slug}`} title={`Open ${label}`} className="font-medium text-brand-dark hover:underline">{label}</Link>
    : <span className="font-medium text-slate-700">{label}</span>;
}

// What this system knows about the case behind a saved MIS row.
function systemStatus(row) {
  if (!row.caseId) return { text: "Not in the system", color: "red" };
  if (row.caseLoginDone || !["documentReceive", "nameCheck", "login"].includes(row.caseStage)) return { text: "Logged in", color: "green" };
  if (row.caseStage === "login") return { text: "Pending at Login PMSG", color: "amber" };
  return { text: `Before login (${STAGE_LABEL[row.caseStage] ?? row.caseStage})`, color: "gray" };
}

const COLUMNS = [
  ["Consumer Number (BP SC)", (r) => r.bpScNumber, { mono: true }],
  ["Customer", (r) => r.caseCustomer || r.consumerName],
  ["Case ID", (r) => r.caseId, { mono: true }],
  ["Mobile No.", (r) => r.mobileNo],
  ["Discom Name", (r) => r.discomName],
  ["Sub Division Name", (r) => r.subDivisionName],
  ["Proposed Capacity (kWp)", (r) => r.proposedCapacity, { num: true }],
  ["Status", (r) => r.status],
  ["Status Changed", (r) => <DateCell value={r.statusChangedAt} />],
  ["Portal Approval", (r) => r.portalApprovalDate],
  ["Subsidy Redeem", (r) => r.subsidyRedeemDate],
  ["Subsidy Reference", (r) => r.subsidyReference],
  ["Central Disbursal", (r) => r.centralDisbursalDate],
  ["State Disbursal", (r) => r.stateDisbursalDate],
];

// Login PMSG > Upload MIS: every saved MIS row (table login_mis), one server page at a time.
// `refresh` changes after an upload so the list is read again.
export default function SavedMisTable({ refresh }) {
  const [group, setGroup] = useState("all");
  const [q, setQ] = useState("");
  const [debounced, setDebounced] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [details, setDetails] = useState(null); // saved MIS row whose every column is shown (eye icon, uses the loaded row)
  // The answer of the latest request; loading = the answer is for an older request.
  const key = JSON.stringify([page, pageSize, group, debounced, refresh]);
  const [answer, setAnswer] = useState({ key: "", data: null, error: "" });
  const loading = answer.key !== key;
  const { data, error } = answer;

  useEffect(() => {
    const timer = setTimeout(() => { setDebounced(q.trim()); setPage(1); }, 300);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    let live = true;
    const params = new URLSearchParams({ list: "1", page: String(page), pageSize: String(pageSize), group, q: debounced });
    fetch(`/api/login-mis?${params}`)
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!live) return;
        if (!response.ok) setAnswer({ key, data: null, error: body.error || "Could not load the saved MIS." });
        else { setAnswer({ key, data: body, error: "" }); if (body.page !== page) setPage(body.page); }
      })
      .catch(() => { if (live) setAnswer({ key, data: null, error: "Could not load the saved MIS." }); });
    return () => { live = false; };
  }, [key, page, pageSize, group, debounced]);

  const rows = data?.rows ?? [];
  const counts = data?.counts;

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-600"><Database size={17} /></span>
          <div>
            <div className="font-semibold text-slate-800">Saved MIS</div>
            <div className="text-xs text-slate-500">Every row uploaded so far{counts ? ` · ${counts.all} saved` : ""}</div>
          </div>
        </div>
        <div className="flex h-10 w-full max-w-xs items-center gap-2 rounded-lg border border-slate-200 px-3 text-slate-400 focus-within:border-brand">
          <Search size={16} />
          <input placeholder="Search consumer number, name, application..." value={q} onChange={(e) => setQ(e.target.value)} className="w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400" />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 px-5 pb-3">
        {GROUPS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => { setGroup(key); setPage(1); }} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${group === key ? "border-brand bg-brand text-white" : "border-slate-200 bg-white text-slate-600 hover:border-brand"}`}>
            {label} {counts && <span className="opacity-70">{counts[key]}</span>}
          </button>
        ))}
      </div>

      {error && <div className="mx-5 mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">{error}</div>}

      <div className={`${T.TABLE_WRAP} hidden md:block`}>
        <table className={`${T.TABLE} min-w-[1100px]`}>
          <thead>
            <tr>
              <th className={T.TH}>Details</th>
              {COLUMNS.map(([label]) => <th key={label} className={T.TH}>{label}</th>)}
              <th className={T.TH}>Current page in system</th>
              <th className={T.TH}>System Status</th>
              <th className={T.TH}>Last uploaded</th>
            </tr>
          </thead>
          <tbody>
            {loading && !rows.length && Array.from({ length: 6 }).map((_, i) => (
              <tr key={i}><td colSpan={COLUMNS.length + 4} className={T.TD}><div className="skeleton h-4 w-full" /></td></tr>
            ))}
            {rows.map((r) => {
              const st = systemStatus(r);
              return (
                <tr key={r.id} className={T.ROW}>
                  <td className={T.TD}><DetailsButton onClick={() => setDetails(r)} name={r.caseCustomer || r.consumerName} /></td>
                  {COLUMNS.map(([label, get, opts]) => {
                    const value = get(r);
                    return <td key={label} className={`${T.TD} ${opts?.mono ? T.MONO : ""} ${opts?.num ? T.NUM : ""}`}>{value || dash}</td>;
                  })}
                  <td className={T.TD}>{systemPage(r)}</td>
                  <td className={T.TD}><Pill color={st.color}>{st.text}</Pill></td>
                  <td className={T.TD}><DateCell value={r.lastUploadedAt} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <DetailsModal
        open={!!details}
        onClose={() => setDetails(null)}
        title="Saved MIS details"
        caseId={details?.caseId}
        subtitle={details ? details.bpScNumber : ""}
        items={details ? [
          ...COLUMNS.map(([label, get, opts]) => ({ label, value: get(details), mono: opts?.mono })),
          { label: "Current page in system", value: systemPage(details) },
          { label: "System Status", value: <Pill color={systemStatus(details).color}>{systemStatus(details).text}</Pill> },
          { label: "Last uploaded", value: <DateCell value={details.lastUploadedAt} /> },
          { label: "Status history", value: <MisStatusHistory key={details.bpScNumber} bp={details.bpScNumber} /> },
        ] : []}
      />

      {loading && !rows.length && <MobileCardSkeleton />}
      {rows.length > 0 && (
        <MobileCardList>
          {rows.map((r) => {
            const st = systemStatus(r);
            return (
              <MobileCard
                key={r.id}
                title={<span className="font-medium text-slate-800">{r.caseCustomer || r.consumerName || r.bpScNumber}</span>}
                sub={<span className={T.MONO}>{r.bpScNumber}</span>}
                badge={<Pill color={st.color}>{st.text}</Pill>}
                fields={[
                  ...COLUMNS.slice(2).map(([label, get, opts]) => ({ label, value: get(r) || null, mono: opts?.mono, num: opts?.num })),
                  { label: "Current page in system", value: systemPage(r) },
                  { label: "Last uploaded", value: <DateCell value={r.lastUploadedAt} /> },
                ]}
              />
            );
          })}
        </MobileCardList>
      )}

      {!loading && !rows.length && !error && (
        <div className="flex flex-col items-center gap-2 py-14 text-slate-400">
          <Inbox size={24} />
          <div className="text-sm font-medium text-slate-700">{debounced || group !== "all" ? "No matching rows" : "No MIS saved yet"}</div>
          <div className="text-sm">{debounced || group !== "all" ? "Change or clear the search and filter" : "Upload a MIS file and its rows are kept here"}</div>
        </div>
      )}

      <div className="border-t border-slate-200">
        <TablePagination page={data?.page ?? 1} pages={data?.pages ?? 1} pageSize={pageSize} total={data?.total ?? 0} noun="rows" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </div>
    </div>
  );
}
