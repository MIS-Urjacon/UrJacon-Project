"use client";
import { useState } from "react";
import { UserPlus } from "lucide-react";
import AssignDialog from "@/components/AssignDialog";
import { useMe } from "@/lib/useMe";
import { canManagePageAssignment, assigneeIdsForPage } from "@/lib/assign";
import { STEP_PAGE } from "@/lib/access";
import { correctionFileFor } from "@/lib/correctionFile";

// Checkbox selection + bulk "Assign" for a table. Admin, management, and the
// page's normal assignees get the assignment controls.
export function useCanAssign(page) {
  return canManagePageAssignment(useMe(), page);
}

export function useSelection(rows) {
  const [ids, setIds] = useState([]);
  const selected = rows.filter((row) => ids.includes(row.id));
  const all = rows.length > 0 && selected.length === rows.length;
  return {
    selected,
    all,
    some: selected.length > 0 && !all,
    isChecked: (id) => ids.includes(id),
    toggle: (id, on) => setIds((current) => (on ? [...current, id] : current.filter((value) => value !== id))),
    toggleAll: (on) => setIds(on ? rows.map((row) => row.id) : []),
    clear: () => setIds([]),
  };
}

const box = "h-4 w-4 cursor-pointer rounded border-slate-300 accent-[var(--color-brand)]";

export function SelectAllBox({ sel }) {
  return (
    <input
      type="checkbox"
      aria-label="Select all"
      className={box}
      checked={sel.all}
      ref={(element) => { if (element) element.indeterminate = sel.some; }}
      onChange={(event) => sel.toggleAll(event.target.checked)}
    />
  );
}

export function RowBox({ sel, row }) {
  return (
    <input
      type="checkbox"
      aria-label={`Select ${row.customerName ?? row.id}`}
      className={box}
      checked={sel.isChecked(row.id)}
      onChange={(event) => sel.toggle(row.id, event.target.checked)}
    />
  );
}

// Toolbar button: assigns every ticked row to one employee in a single step.
export function BulkAssign({ type, page, sel, onDone }) {
  const [open, setOpen] = useState(false);
  const count = sel.selected.length;
  const first = sel.selected[0];
  // A Name Correction / Owner Change case whose file is ready moves to Make Agreement as soon as it is assigned.
  const movesOn = type === "case" && sel.selected.some((row) => STEP_PAGE[row.stage] === page && correctionFileFor(row, row.stage)?.readyAt);
  return (
    <>
      {count > 0 && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-dark px-3 text-sm font-medium text-white transition-colors hover:bg-[#186e64]"
        >
          <UserPlus size={15} />
          Assign{count > 1 ? ` (${count})` : ""}
        </button>
      )}
      <AssignDialog
        open={open}
        type={type}
        page={page}
        ids={sel.selected.map((row) => row.id)}
        current={count === 1 ? assigneeIdsForPage(first, page) : []}
        note={movesOn ? "File ready: choose the employee who will complete this case. It stays here for them and admin; after they complete it, it moves to Make Agreement." : ""}
        onClose={() => setOpen(false)}
        onDone={(message) => {
          setOpen(false);
          onDone(message);
        }}
      />
    </>
  );
}
