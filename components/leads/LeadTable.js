"use client";

import { Image as ImageIcon, Inbox } from "lucide-react";
import AssigneeCell, { AssignmentCell } from "@/components/AssigneeCell";
import { DateCell, Pill } from "@/components/ui";
import * as T from "@/components/tableStyles";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";

// Lead tables (Leads, Lead Tracker, Quotation history): one value per column, the
// Action and Customer columns pinned on the left. Column shape: { key, label, render(lead), num?, mono? }.

const EMPTY = <span className="text-slate-300">—</span>;
const TEMPERATURE_COLOR = { Interested: "green", "Not Interested": "red", "Follow up Required": "amber" };
const text = (v) => (v === undefined || v === null || v === "" ? EMPTY : v);
const clip = (v) => (v ? <span className="block max-w-[240px] truncate" title={v}>{v}</span> : EMPTY);

// The site photo taken with Add lead (lead.locationPhoto): an icon only, it opens the photo in a new tab.
export function SitePhoto({ photo }) {
  if (!photo?.url) return EMPTY;
  return (
    <a
      href={photo.url}
      target="_blank"
      rel="noreferrer"
      title={`Open site photo${photo.name ? ` (${photo.name})` : ""}`}
      aria-label="Open site photo"
      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white align-middle text-slate-500 transition-colors hover:border-brand hover:text-brand-dark"
    >
      <ImageIcon size={16} />
    </a>
  );
}

// Columns every lead table starts with (after Customer).
export const LEAD_ID = [
  { key: "id", label: "Lead ID", mono: true, render: (l) => text(l.id) },
  { key: "mobile", label: "Mobile", mono: true, render: (l) => text(l.mobile) },
  { key: "created", label: "Created", render: (l) => <DateCell value={l.timestamp} /> },
  { key: "source", label: "Source", render: (l) => text(l.source) },
  { key: "agent", label: "Submitted By", render: (l) => text(l.agent) },
  { key: "kw", label: "kW Wanted", num: true, render: (l) => (l.kwWanted ? `${l.kwWanted} kW` : EMPTY) },
  { key: "productCode", label: "Product Code", mono: true, render: (l) => text(l.productCode) },
  { key: "sitePhoto", label: "Site Photo", render: (l) => <SitePhoto photo={l.locationPhoto} /> },
];

// Who has the work: shown before the Lead ID on every lead table.
export const ASSIGN_COLUMNS = [
  { key: "assigned", label: "Assigned To", render: (l) => <AssigneeCell row={l} /> },
];

// Columns every lead table ends with.
export const leadTail = (stageLabel) => [
  { key: "assignment", label: "Assignment", render: (l) => <AssignmentCell row={l} /> },
  { key: "followUp", label: "Next Follow-up", render: (l) => <DateCell value={l.nextFollowUp} /> },
  { key: "priority", label: "Priority", render: (l) => (l.temperature ? <Pill color={TEMPERATURE_COLOR[l.temperature]}>{l.temperature}</Pill> : EMPTY) },
  { key: "stage", label: "Stage", render: (l) => <Pill color="blue">{stageLabel(l) ?? "Open"}</Pill> },
];

export const ISSUE_COLUMNS = [
  { key: "issue", label: "Issue", render: (l) => (l.issue?.open ? <span title={l.issue.description}><Pill color="red">Issue</Pill></span> : EMPTY) },
  { key: "issueType", label: "Issue Type", render: (l) => (l.issue?.open ? clip(l.issue.type) : EMPTY) },
];

export { clip, text, EMPTY };

// Optional `renderDetails(lead)` adds a pinned "Details" column right after Action (Leads page: one button that
// shows every column of the row). Other pages do not pass it, so their tables are unchanged.
const DETAILS_W = 72;
export default function LeadTable({ rows, loading, columns, actionHeader, renderAction, renderDetails, isPicked = () => false, empty, wideAction = false }) {
  const hasAction = Boolean(renderAction);
  const hasDetails = hasAction && Boolean(renderDetails);
  const pinCustomer = !hasAction ? T.PIN_FIRST : wideAction ? T.PIN_AFTER_WIDE : T.PIN_AFTER_ACTION;
  const actionW = wideAction === "xl" ? T.ACTION_W_XL : wideAction ? T.ACTION_W_WIDE : T.ACTION_W;
  const actionPx = wideAction === "xl" ? 176 : wideAction ? 168 : 104;
  const customerPin = hasDetails ? { left: actionPx + DETAILS_W } : undefined;
  const detailsStyle = { left: actionPx, width: DETAILS_W, minWidth: DETAILS_W, maxWidth: DETAILS_W };
  const colCount = (hasAction ? 1 : 0) + (hasDetails ? 1 : 0) + 1 + columns.length;
  return (
    <div className={T.TABLE_WRAP}>
      <table className={`${T.TABLE} hidden md:table`}>
        <thead>
          <tr>
            {hasAction && (
              <th className={`${T.TH} ${T.PIN_ACTION} ${T.PIN_PAD} ${actionW} z-30`}>
                <div className="flex items-center gap-3">{actionHeader}</div>
              </th>
            )}
            {hasDetails && <th style={detailsStyle} className={`${T.TH} sticky ${T.PIN_PAD} z-30`}>Details</th>}
            <th style={customerPin} className={`${T.TH} ${pinCustomer} ${T.PIN_EDGE} ${T.PIN_PAD} z-30`}>Customer</th>
            {columns.map((c) => (
              <th key={c.key} className={`${T.TH} ${c.num ? "text-right" : ""}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {loading &&
            Array.from({ length: 6 }).map((_, i) => (
              <tr key={i}>
                <td colSpan={colCount} className="h-12 border-b border-slate-100 px-4">
                  <div className="skeleton h-4 w-full max-w-[900px]" />
                </td>
              </tr>
            ))}
          {!loading &&
            rows.map((lead) => {
              const picked = isPicked(lead);
              const pinBg = picked ? T.PIN_BG_SELECTED : T.PIN_BG;
              return (
                <tr key={lead.id} className={picked ? T.ROW_SELECTED : T.ROW}>
                  {hasAction && (
                    <td className={`${T.TD} ${T.PIN_ACTION} ${T.PIN_PAD} ${actionW} z-10 ${pinBg}`}>
                      <div className="flex items-center gap-3">{renderAction(lead)}</div>
                    </td>
                  )}
                  {hasDetails && <td style={detailsStyle} className={`${T.TD} sticky ${T.PIN_PAD} z-10 ${pinBg}`}>{renderDetails(lead)}</td>}
                  <td style={customerPin} className={`${T.TD} ${pinCustomer} ${T.PIN_EDGE} ${T.PIN_PAD} z-10 ${pinBg}`}>
                    <span className="font-medium text-slate-900">{lead.customerName || "—"}</span>
                  </td>
                  {columns.map((c) => (
                    <td key={c.key} className={`${T.TD} ${c.num ? T.NUM : ""} ${c.mono ? T.MONO : ""}`}>
                      {c.render(lead) ?? EMPTY}
                    </td>
                  ))}
                </tr>
              );
            })}
        </tbody>
      </table>
      {loading && <MobileCardSkeleton />}
      {!loading && rows.length > 0 && (
        <MobileCardList>
          {rows.map((lead) => (
            <MobileCard
              key={lead.id}
              selected={isPicked(lead)}
              title={<span className="font-medium text-slate-900">{lead.customerName || "—"}</span>}
              fields={columns.map((c) => ({ label: c.label, value: c.render(lead) ?? EMPTY, num: c.num, mono: c.mono }))}
              footer={hasAction ? renderAction(lead) : null}
            />
          ))}
        </MobileCardList>
      )}
      {!loading && rows.length === 0 && empty && (
        <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
          <Inbox size={24} />
          <div className="text-sm font-medium text-slate-700">{empty[0]}</div>
          {empty[1] && <div className="text-sm">{empty[1]}</div>}
        </div>
      )}
    </div>
  );
}
