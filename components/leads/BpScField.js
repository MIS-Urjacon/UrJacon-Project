"use client";

import { useEffect, useState } from "react";
import { Label } from "@/components/steps/shared";

// BP SC Number with suggestions from the imported consumer data (Leads > Import): after 3 digits it lists the
// matching SCNOs (the full number too); picking one fills the number, Customer Name, Mobile Number and Village.
// Each suggestion also shows the imported Section, phase, CD and the TPWODL / Wesco arrears (when the file had them).
// Without imported data it is the same plain input as before.
const rupees = (n) => `₹${Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
// "ESO NO - I PADAMPUR · 3PHASE · CD 3 · TPWODL ₹0.02 · Wesco ₹0" (only what the imported file had).
const detailLine = (c) => [
  c.sectionName,
  c.ph,
  c.cd != null ? `CD ${c.cd}` : "",
  c.tpwodlArrear != null ? `TPWODL ${rupees(c.tpwodlArrear)}` : "",
  c.wescoArrear != null ? `Wesco ${rupees(c.wescoArrear)}` : "",
].filter(Boolean).join(" · ");

export default function BpScField({ required, optional = true, disabled, className = "field", placeholder, value, onChange, onPick }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [note, setNote] = useState(""); // why there is no suggestion: no match, or the request failed
  const q = String(value ?? "").replace(/\s+/g, "");
  useEffect(() => {
    if (q.length < 3) { setList([]); setNote(""); return undefined; }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await fetch(`/api/consumers?q=${encodeURIComponent(q)}`, { cache: "no-store", signal: controller.signal });
        const body = await r.json().catch(() => null);
        if (!r.ok) {
          setList([]);
          setNote(body?.error ? `Suggestions unavailable: ${body.error}` : `Suggestions could not load (error ${r.status})`);
          return;
        }
        const found = Array.isArray(body) ? body : [];
        setList(found);
        setNote(found.length ? "" : "No match in the imported consumer data (Leads > Import)");
        // A number typed in full is highlighted, so Enter picks it.
        setActive(found.findIndex((c) => c.bpScNumber === q));
      } catch (error) {
        if (error.name !== "AbortError") { setList([]); setNote("Suggestions could not load. Check the connection"); }
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);
  const shown = open && list.length > 0;
  const showNote = open && !shown && q.length >= 3 && Boolean(note);
  const pick = (c) => { onPick(c); setOpen(false); };
  function keys(event) {
    if (!shown) return;
    if (event.key === "ArrowDown") { event.preventDefault(); setActive((i) => Math.min(list.length - 1, i + 1)); }
    else if (event.key === "ArrowUp") { event.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (event.key === "Enter") { event.preventDefault(); pick(list[active >= 0 ? active : 0]); }
    else if (event.key === "Escape") setOpen(false);
  }
  return (
    <label className="block">
      <Label required={required}>BP SC Number{optional && <span className="font-normal text-slate-400"> (optional)</span>}</Label>
      <div className="relative">
        <input
          className={className}
          type="text"
          required={required}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          role="combobox"
          aria-expanded={shown}
          aria-controls="bp-sc-suggestions"
          value={value ?? ""}
          onChange={(event) => { onChange(event.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={keys}
        />
        {shown && (
          <ul id="bp-sc-suggestions" role="listbox" className="absolute left-0 right-0 top-full z-30 mt-1 max-h-64 overflow-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
            {list.map((c, i) => (
              <li
                key={c.bpScNumber}
                role="option"
                aria-selected={i === active}
                onMouseDown={(event) => { event.preventDefault(); pick(c); }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-3 py-2 text-sm ${i === active ? "bg-brand-50" : ""}`}
              >
                <div className="font-mono font-semibold text-slate-800">{c.bpScNumber}</div>
                <div className="truncate text-xs text-slate-500">{c.customerName} · {c.village}{c.mobileNumber ? ` · ${c.mobileNumber}` : ""}</div>
                {detailLine(c) && <div className="truncate text-xs text-slate-400" title={detailLine(c)}>{detailLine(c)}</div>}
              </li>
            ))}
          </ul>
        )}
        {showNote && (
          <div role="status" className="absolute left-0 right-0 top-full z-30 mt-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 shadow-lg">
            {note}
          </div>
        )}
      </div>
    </label>
  );
}
