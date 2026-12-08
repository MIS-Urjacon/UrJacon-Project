"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Inbox, Search } from "lucide-react";
import { DateCell, Pill } from "@/components/ui";
import * as T from "@/components/tableStyles";
import { fetchFilterOptions, InlineFilters, useTableFilters } from "@/components/TableFilters";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import { DetailsButton, DetailsModal, DETAILS_W, detailsStyle } from "@/components/RowDetails";

const FILTERS = [
  { key: "bp", label: "BP SC Number", get: (r) => r.bpScNumber },
  { key: "customer", label: "Customer Name", get: (r) => r.customerName },
];

const th = T.TH;
const td = T.TD;
const STATUS_COLOR = { Active: "amber", Closed: "green", Removed: "gray" };

const shortDay = (value) => (value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-");

// Who got which work and when: every assignment (and every take-back) is logged here.
// Admin / management see everything; everyone else sees only the work assigned to them.
export default function AssignWorkPage() {
  const [data, setData] = useState({ rows: [], all: false, available: true, total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("active");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [details, setDetails] = useState(null); // assignment whose every column is shown (eye icon, uses the loaded row)
  const filters = useTableFilters(FILTERS, () => setPage(1));
  const debouncedQuery = useDebouncedValue(q);

  function requestParams() {
    const params = new URLSearchParams({ paginate: "1", tab, page: String(page), pageSize: String(pageSize) });
    if (debouncedQuery) params.set("q", debouncedQuery);
    Object.entries(filters.values).forEach(([key, value]) => { if (value) params.set(`filter.${key}`, value); });
    return params;
  }

  function searchFilterOptions(key, term, signal) {
    return fetchFilterOptions("/api/assignments", requestParams(), key, term, signal);
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = requestParams();
    setLoading(true);
    fetch(`/api/assignments?${params}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : { rows: [], available: true, total: 0, page: 1, pages: 1, counts: {}, filterOptions: {} }))
      .then((j) => { setData(j); setLoading(false); })
      .catch((error) => { if (error.name !== "AbortError") setLoading(false); });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, page, pageSize, debouncedQuery, filters.values]);

  const cur = data.page || 1;
  const rowOffset = (cur - 1) * pageSize;
  const shown = data.rows;
  const tabs = [["active", "Active", data.counts?.active ?? 0], ["history", "History", data.counts?.history ?? 0]];

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <h1 className={T.PAGE_TITLE}>Assign Work</h1>
        <p className={T.PAGE_SUB}>
          {data.all
            ? "Every assignment of leads and cases: who it went to, who assigned it and when. Assign work from the Assign button on any page; the assignee gets a message in the bell. Temporary = assigned with an Assign button (until the work moves on); Permanent = set in Settings > Assignees (all work on that page)."
            : "The work assigned to you, with the date it was assigned."}
        </p>
      </div>

      {!data.available && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          The assignment log table is not created yet. Run <b>npx prisma migrate deploy --config prisma7.config.ts</b> once; until then assignments still work but are not tracked here.
        </div>
      )}

      <div className={T.CARD}>
        <div className={T.TABS}>
          {tabs.map(([k, label, count]) => (
            <button
              key={k}
              onClick={() => { setTab(k); setPage(1); }}
              className={T.tabClass(tab === k)}
            >
              {label}
              <span className={T.tabCount(tab === k)}>{count}</span>
            </button>
          ))}
        </div>

        <div className={T.TOOLBAR}>
          <div className={T.SEARCH}>
            <Search size={16} />
            <input
              placeholder="Search"
              aria-label="Search customer, BP SC number, employee, page"
              value={q}
              onChange={(e) => { setQ(e.target.value); setPage(1); }}
              className={T.SEARCH_INPUT}
            />
          </div>
          <InlineFilters defs={FILTERS} filters={filters} options={data.filterOptions} searchOptions={searchFilterOptions} />
          <div className="flex items-center gap-4">
            <div className="text-sm tabular-nums text-slate-500">{data.total} {data.total === 1 ? "assignment" : "assignments"}</div>
          </div>
        </div>
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead>
              <tr>
                <th scope="col" className={`${th} ${T.NUM}`}>No.</th>
                <th style={detailsStyle(0)} className={`${th} sticky ${T.PIN_PAD} z-30`}>Details</th>
                <th style={{ left: DETAILS_W }} className={`${th} ${T.PIN_FIRST} ${T.PIN_EDGE} ${T.PIN_PAD} z-30`}>Customer</th>
                <th className={th}>Record ID</th>
                <th className={th}>Assign Date</th>
                <th className={th}>Assigned At</th>
                <th className={th}>BP SC Number</th>
                <th className={th}>Type</th>
                <th className={th}>Work / Page</th>
                <th className={th}>Assigned To</th>
                <th className={th}>Assigned By</th>
                <th className={th}>Message</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => (
                <tr key={i}><td colSpan={13} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>
              ))}
              {!loading && shown.map((r, i) => (
                <tr key={r.id} className={T.ROW}>
                  <td className={`${td} ${T.NUM}`}>{rowOffset + i + 1}</td>
                  <td style={detailsStyle(0)} className={`${td} sticky ${T.PIN_PAD} z-10 ${T.PIN_BG}`}><DetailsButton onClick={() => setDetails(r)} name={r.customerName} /></td>
                  <td style={{ left: DETAILS_W }} className={`${td} ${T.PIN_FIRST} ${T.PIN_EDGE} ${T.PIN_PAD} z-10 ${T.PIN_BG}`}><span className="font-medium text-slate-900">{r.customerName || "—"}</span></td>
                  <td className={`${td} ${T.MONO}`}>{r.recordId || "—"}</td>
                  <td className={`${td} tabular-nums`}>{shortDay(r.assignedOn)}</td>
                  <td className={td}><DateCell value={r.assignedAt} /></td>
                  <td className={`${td} ${T.MONO}`}>{r.bpScNumber || "—"}</td>
                  <td className={td}><Pill color={r.kind === "permanent" ? "blue" : "amber"}>{r.kind === "permanent" ? "Permanent" : "Temporary"}</Pill></td>
                  <td className={td}>{r.page ? <Link href={`/${r.page}`} className="font-medium text-brand-dark transition-colors hover:underline">{r.pageLabel || r.page}</Link> : "-"}</td>
                  <td className={`${td} font-medium text-slate-800`}>{r.action === "removed" ? <span className="font-normal text-slate-400">Assignment removed</span> : r.assignedToName}</td>
                  <td className={td}>{r.assignedByName || "-"}</td>
                  <td className={td}>{r.action === "removed" ? <span className="text-slate-300">-</span> : <Pill color={r.seenAt ? "green" : "amber"}>{r.seenAt ? "Read" : "Not read"}</Pill>}</td>
                  <td className={td}><Pill color={STATUS_COLOR[r.status] ?? "gray"}>{r.status}</Pill></td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <MobileCardSkeleton />}
          {!loading && shown.length > 0 && (
            <MobileCardList>
              {shown.map((r, i) => (
                <MobileCard
                  key={r.id}
                  title={<span className="font-medium text-slate-900">{r.customerName || "—"}</span>}
                  sub={<><span className="mr-2 tabular-nums">No. {rowOffset + i + 1}</span><span className={T.MONO}>{r.recordId || "—"}</span></>}
                  badge={<Pill color={STATUS_COLOR[r.status] ?? "gray"}>{r.status}</Pill>}
                  fields={[
                    { label: "Assign Date", value: shortDay(r.assignedOn), num: true },
                    { label: "Assigned At", value: <DateCell value={r.assignedAt} /> },
                    { label: "BP SC Number", value: r.bpScNumber || "—", mono: true },
                    { label: "Type", value: <Pill color={r.kind === "permanent" ? "blue" : "amber"}>{r.kind === "permanent" ? "Permanent" : "Temporary"}</Pill> },
                    { label: "Work / Page", value: r.page ? <Link href={`/${r.page}`} className="font-medium text-brand-dark hover:underline">{r.pageLabel || r.page}</Link> : "-" },
                    { label: "Assigned To", value: r.action === "removed" ? <span className="text-slate-400">Assignment removed</span> : r.assignedToName },
                    { label: "Assigned By", value: r.assignedByName || "-" },
                    { label: "Message", value: r.action === "removed" ? "-" : <Pill color={r.seenAt ? "green" : "amber"}>{r.seenAt ? "Read" : "Not read"}</Pill> },
                  ]}
                />
              ))}
            </MobileCardList>
          )}
          {!loading && shown.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <Inbox size={24} />
              <div className="text-sm font-medium text-slate-700">{tab === "active" ? "No active assignments" : "No assignment history yet"}</div>
            </div>
          )}
        </div>

        <DetailsModal
          open={!!details}
          onClose={() => setDetails(null)}
          title="Assignment details"
          subtitle={details ? `${details.customerName || "—"} · ${details.recordId || ""}` : ""}
          items={details ? [
            { label: "Customer", value: details.customerName },
            { label: "Record ID", value: details.recordId, mono: true },
            { label: "Assign Date", value: shortDay(details.assignedOn) },
            { label: "Assigned At", value: <DateCell value={details.assignedAt} /> },
            { label: "BP SC Number", value: details.bpScNumber, mono: true },
            { label: "Type", value: <Pill color={details.kind === "permanent" ? "blue" : "amber"}>{details.kind === "permanent" ? "Permanent" : "Temporary"}</Pill> },
            { label: "Work / Page", value: details.pageLabel || details.page },
            { label: "Assigned To", value: details.action === "removed" ? "Assignment removed" : details.assignedToName },
            { label: "Assigned By", value: details.assignedByName },
            { label: "Message", value: details.action === "removed" ? "" : <Pill color={details.seenAt ? "green" : "amber"}>{details.seenAt ? "Read" : "Not read"}</Pill> },
            { label: "Status", value: <Pill color={STATUS_COLOR[details.status] ?? "gray"}>{details.status}</Pill> },
          ] : []}
        />

        <TablePagination page={cur} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="results" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </div>
    </div>
  );
}
