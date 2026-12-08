"use client";

// "Assigned To" and "Assignment" columns. Explicit: the employees chosen by admin / management
// (with who and when). Automatic: everyone who has access to the page the work is on.

const none = <span className="text-slate-300">—</span>;

// Who has the work: names on one line, full list on hover. Explicit assignees, or the page's default assignees.
export default function AssigneeCell({ row }) {
  const label = row?.assigneesLabel ?? row?.assignedToName;
  if (!label) return none;
  // A temporary assignee comes first; the page's default assignee(s) follow it in a quieter colour.
  const rest = !row.assigneesAuto ? row.defaultAssigneesLabel : "";
  return (
    <span className={`block max-w-56 truncate ${row.assigneesAuto ? "text-slate-500" : "font-medium text-slate-800"}`} title={rest ? `${label} (default: ${rest})` : label}>
      {label}
      {rest && <span className="font-normal text-slate-400">, {rest}</span>}
    </span>
  );
}

// How it was given: page access, the page's default people, or by whom and when.
export function AssignmentCell({ row }) {
  const label = row?.assigneesLabel ?? row?.assignedToName;
  if (!label) return none;
  if (row.assigneesAuto) return <span className="text-slate-500">{row.assigneesDefault ? "Default assignee" : "Auto · page access"}</span>;
  const when = row.assignedAt
    ? new Date(row.assignedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
    : "";
  if (!row.assignedBy && !when) return <span className="text-slate-500">Assigned</span>;
  return (
    <span className="whitespace-nowrap text-slate-600">
      {row.assignedBy ? `By ${row.assignedBy}` : "Assigned"}
      {when && <span className="tabular-nums text-slate-400">, {when}</span>}
    </span>
  );
}
