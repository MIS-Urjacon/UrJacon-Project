"use client";

// Issues & Problems > Update popup: the person handling the issue sorts it as Minor or Major (the reporter does not). Choosing is only a
// local selection (no request): the category is sent together with the popup's own submit (Assign / Mark resolved). "Not set" clears it.
// Deal lost / Resolved come from the issue itself.
const OPTIONS = [["", "Not set"], ["Minor", "Minor"], ["Major", "Major"]];

export default function IssueCategory({ row, value, onChange }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 px-4 py-3">
      <span className="text-sm font-medium text-slate-700">Category</span>
      <div className="flex gap-4">
        {OPTIONS.map(([key, label]) => (
          <label key={key || "none"} className="inline-flex cursor-pointer items-center gap-1.5 text-sm text-slate-700">
            <input type="radio" name={`category-${row.id}`} checked={value === key} onChange={() => onChange(key)} className="h-4 w-4 accent-[var(--color-brand-dark,#1f8579)]" />
            {label}
          </label>
        ))}
      </div>
    </div>
  );
}
