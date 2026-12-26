// One look for every data table (step pages, leads, assign work).
//  - The table scrolls inside its card both ways, so the header row stays on top
//    and the identity columns (Action, Customer) stay on the left.
//  - Sentence-case headers, one value per cell, figures right-aligned in tabular digits.

export const TABLE_WRAP = "overflow-auto border-t border-slate-200 md:max-h-[max(420px,calc(100vh-300px))]";
export const TABLE = "w-full border-separate border-spacing-0 text-left text-[13px]";

export const TH =
  "sticky top-0 z-20 h-10 whitespace-nowrap border-b border-slate-200 bg-slate-50 px-4 text-xs font-medium text-slate-500";
export const TD = "h-12 whitespace-nowrap border-b border-slate-100 px-4 text-slate-700";

// Left-pinned columns. The Action column has a fixed width so the next pinned column knows where to start.
export const ACTION_W = "w-[104px] min-w-[104px] max-w-[104px]";
export const PIN_ACTION = "sticky left-0";
export const PIN_AFTER_ACTION = "sticky left-[104px]";
export const ACTION_W_WIDE = "w-[168px] min-w-[168px] max-w-[168px]"; // two buttons (View + Revise)
export const PIN_AFTER_WIDE = "sticky left-[168px]";
export const ACTION_W_XL = "w-[176px] min-w-[176px] max-w-[176px]"; // View + two icon buttons (Revise, New quotation)
export const PIN_FIRST = "sticky left-0";
export const CHECK_W = "w-12 min-w-12 max-w-12"; // the tick-box column (pinned first, Customer after it)
export const PIN_AFTER_CHECK = "sticky left-12";
// Tighter side padding for the pinned Action / Details / Customer cells (they take little space).
export const PIN_PAD = "px-2!";
export const PIN_EDGE = "shadow-[inset_-1px_0_0_#e2e8f0]";

export const ROW = "group transition-colors hover:bg-slate-50";
// Pinned cells need their own background so scrolled cells pass under them.
export const PIN_BG = "bg-white group-hover:bg-slate-50";
export const PIN_BG_SELECTED = "bg-brand-50/60";
export const ROW_SELECTED = "bg-brand-50/60 hover:bg-brand-50";

export const NUM = "text-right tabular-nums";
export const MONO = "font-mono text-[12.5px] text-slate-700";
export const TONE = { amber: "text-amber-700", red: "text-rose-600" };

// Row action button: quiet outline, the brand colour only on hover.
export const ROW_BUTTON =
  "inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition-colors hover:border-brand hover:text-brand-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

// Card, page header and tabs shared by the table pages.
export const CARD = "rounded-xl border border-slate-200 bg-white";
export const PAGE_TITLE = "text-[22px] font-semibold tracking-tight text-slate-900";
export const PAGE_SUB = "mt-1 max-w-3xl text-sm text-slate-500";
export const TABS = "flex gap-4 border-b border-slate-200 px-4 max-md:overflow-x-auto max-md:[&>*]:shrink-0 sm:gap-6 sm:px-5";
export const tabClass = (active) =>
  `-mb-px flex h-12 items-center gap-2 border-b-2 text-sm transition-colors ${
    active ? "border-brand-dark font-medium text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"
  }`;
export const tabCount = (active) =>
  `rounded-md px-1.5 py-0.5 font-mono text-[11px] tabular-nums ${active ? "bg-brand-50 text-brand-dark" : "bg-slate-100 text-slate-500"}`;
export const TOOLBAR = "flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-5";
export const SEARCH =
  "flex h-9 w-64 max-w-full shrink-0 items-center gap-2 max-md:w-full rounded-lg border border-slate-200 px-3 text-slate-400 transition-colors focus-within:border-brand focus-within:shadow-[0_0_0_3px_rgba(47,168,154,0.15)]";
export const SEARCH_INPUT = "w-full bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400";
export const TOOL_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50";
export const WARN_BUTTON =
  "inline-flex h-9 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100";

// Columns not shown in any table (owner decision, 2026-12-26); the Details tab of the customer popup still lists them.
export const HIDDEN_COLUMNS = new Set(["Deal Amount", "Quotation Ref.", "Preferred Payment", "Assignment"]);
