import { CheckCircle2 } from "lucide-react";

// Small shared UI pieces so every step page looks the same.

export function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-slate-500">{label}</span>
        {Icon && <Icon size={16} className="text-slate-400" />}
      </div>
      <div className="mt-3 text-[28px] font-medium leading-none tabular-nums tracking-tight text-slate-900">{value}</div>
      {sub && <div className="mt-2 text-xs text-slate-400">{sub}</div>}
    </div>
  );
}

// The one figure a page leads with: same card, the number in the brand colour.
export function HighlightCard({ label, value, sub, icon: Icon }) {
  return (
    <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-5">
      <div className="flex items-center justify-between">
        <span className="text-sm text-brand-dark">{label}</span>
        {Icon && <Icon size={16} className="text-brand-dark/70" />}
      </div>
      <div className="mt-3 text-[28px] font-medium leading-none tabular-nums tracking-tight text-brand-dark">{value}</div>
      {sub && <div className="mt-2 text-xs text-brand-dark/70">{sub}</div>}
    </div>
  );
}

// Status: a coloured dot and the word, on a faint tint of the same colour.
const PILLS = {
  green: ["bg-emerald-50 text-emerald-800", "bg-emerald-500"],
  amber: ["bg-amber-50 text-amber-800", "bg-amber-500"],
  red: ["bg-rose-50 text-rose-700", "bg-rose-500"],
  blue: ["bg-sky-50 text-sky-800", "bg-sky-500"],
  gray: ["bg-slate-100 text-slate-600", "bg-slate-400"],
};

export function Pill({ children, color = "gray" }) {
  const [cls, dot] = PILLS[color] ?? PILLS.gray;
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-xs font-medium ${cls}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      {children}
    </span>
  );
}

export function Avatar({ name }) {
  const initials = name
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-medium text-slate-600">
      {initials}
    </span>
  );
}

const ROUTE_COLOR = { Loan: "blue", Cash: "green" };
export function RoutePill({ route }) {
  if (!route) return <span className="text-slate-300">—</span>;
  return <Pill color={ROUTE_COLOR[route] ?? "amber"}>{route}</Pill>;
}

// True when the day of `value` is before today (India days).
const indiaDay = (date) => date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export function isBeforeToday(value) {
  const d = value ? new Date(value) : null;
  return Boolean(d) && !Number.isNaN(d.getTime()) && indiaDay(d) < indiaDay(new Date());
}

// Date and time on one line ("28 Nov 26, 10:15"), the time a step quieter. "—" when empty. `late` = red (a passed Planned Date).
export function DateCell({ value, late = false }) {
  if (!value) return <span className="text-slate-300">—</span>;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return <span className="text-slate-300">—</span>;
  return (
    <span className={`whitespace-nowrap tabular-nums ${late ? "font-medium text-rose-600" : "text-slate-700"}`} title={late ? "Planned Date has passed" : undefined}>
      {d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" })}
      <span className={late ? "" : "text-slate-400"}>, {d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
    </span>
  );
}

// Customer name only; the case / lead ID has its own column.
export function CustomerCell({ row }) {
  // After an Owner Change the case carries the new name; hovering shows the earlier name(s).
  const earlier = (row.previousCustomerNames ?? []).map((item) => item?.name).filter(Boolean);
  return <span className="font-medium text-slate-900" title={earlier.length ? `Old name: ${earlier.join(" → ")}` : undefined}>{row.customerName || "—"}</span>;
}

// Read-only strip shown at the top of step popups so the user knows which case it is.
export function CaseSummary({ row, hide = [] }) {
  const items = [
    ["BP SC Number", row.bpScNumber],
    ["Customer", row.customerName],
    ["Village", row.village],
    ["Product Code", row.productCode],
  ].filter(([label]) => !hide.includes(label));
  return (
    <div className={`mb-6 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-4 ${items.length === 4 ? "sm:grid-cols-4" : "sm:grid-cols-3"}`}>
      {items.map(([k, v]) => (
        <div key={k}>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{k}</div>
          {/* The customer name is the most important value of every popup: it wraps instead of being cut. */}
          <div className={`mt-0.5 text-sm font-semibold text-slate-800 ${k === "Customer" ? "break-words" : "truncate"}`}>{v || "-"}</div>
          {k === "Customer" && row.previousCustomerNames?.length > 0 && (
            <div className="truncate text-xs font-normal text-slate-400" title={row.previousCustomerNames.map((item) => item.name).join(" → ")}>Old name: {row.previousCustomerNames[row.previousCustomerNames.length - 1].name}</div>
          )}
        </div>
      ))}
    </div>
  );
}

export function Button({ variant = "primary", className = "", ...props }) {
  const styles = {
    primary:
      "bg-brand-dark text-white hover:bg-[#186e64] disabled:opacity-60",
    outline: "border border-brand text-brand-dark hover:bg-brand-50",
    ghost: "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
  };
  return (
    <button
      className={`inline-flex h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 ${styles[variant]} ${className}`}
      {...props}
    />
  );
}

export function Toast({ message }) {
  if (!message) return null;
  return (
    <div className="anim-slide fixed bottom-6 right-6 z-[60] flex items-center gap-2.5 rounded-lg bg-slate-900 px-4 py-3 text-sm text-white shadow-lg shadow-slate-900/10">
      <CheckCircle2 size={16} className="text-emerald-400" />
      {message}
    </div>
  );
}
