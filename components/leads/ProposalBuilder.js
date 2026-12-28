"use client";

import { useEffect, useMemo, useState } from "react";
import { Camera, ChevronDown, MapPin, Upload, X } from "lucide-react";
import { pdfFirstPageImage } from "@/components/steps/PdfPages";
import { useCameraDevice } from "@/lib/useTouch";
import {
  AC_SIZES, BASE_BRANDS, BRAND_LABEL, DEF, EARTHS, NDCR_STRUCT, PRODUCTS, STRUCTS, applyProduct, buildMap, compute, earthAdder,
  filtered, geoSearch, inr, kwStr, num, priceOf, codeOf, productOf, setKey, siteLoc, sizeMismatch, structAdder, today,
} from "@/lib/proposal/engine";

// The proposal builder (left side of the UrjaCon Proposal Studio) in this site's form style.
// Everything it edits is the builder state `proposal.state`; the document preview reads the same state.

export function Chips({ value, options, onPick }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map(([v, label, tag]) => (
        <button key={v} type="button" onClick={() => onPick(v)}
          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${String(value) === String(v) ? "border-brand bg-brand text-white shadow-sm" : "border-slate-200 bg-white text-slate-600 hover:border-brand hover:text-brand-dark"}`}>
          {label}{tag ? <span className="ml-1 opacity-70">{tag}</span> : null}
        </button>
      ))}
    </div>
  );
}

const Legend = ({ children }) => <div className="mb-1.5 mt-3 text-[10px] font-semibold uppercase tracking-wider text-slate-400 first:mt-0">{children}</div>;
const Hint = ({ children }) => (children ? <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{children}</p> : null);

function Field({ label, className = "", children }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="mb-1.5 block text-sm font-medium text-slate-700">{label}</span>
      {children}
    </label>
  );
}

function Section({ n, title, right, open = false, children }) {
  return (
    <details open={open} className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-dark">{n}</span>
        <span className="font-semibold text-slate-800">{title}</span>
        {right && <span className="text-xs font-medium text-slate-400">{right}</span>}
        <ChevronDown size={16} className="ml-auto text-slate-400 transition group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t border-slate-100 px-5 py-4">{children}</div>
    </details>
  );
}

const CLOSED = { open: false, at: 0, term: "" };

// The builder column is narrow (the template is on the right), so fields sit two per row.
const Grid = ({ children }) => <div className="grid grid-cols-2 gap-3">{children}</div>;

export default function ProposalBuilder({ proposal, setProposal, paymentMode, modeOptions, onPaymentMode, walkIn = false }) {
  const s = proposal.state;
  const media = proposal.media;
  const camera = useCameraDevice(); // phones: a Camera button next to Upload
  const c = compute(s);
  const p = c.p;
  const [mapNote, setMapNote] = useState("");
  const [mapChoices, setMapChoices] = useState([]);
  const [busy, setBusy] = useState("");
  const [ll, setLl] = useState({ lat: "", lng: "" }); // latitude / longitude boxes while they are being typed
  const [search, setSearch] = useState(CLOSED); // product code dropdown: open, highlighted row, what is typed in its search box

  // Today's date is set after mount (no new Date() while prerendering).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (!s.date) setProposal((cur) => (cur.state.date ? cur : { ...cur, state: { ...cur.state, date: today() } })); }, [s.date, setProposal]);

  const upd = (key, value) => setProposal((cur) => {
    const next = { ...cur.state, [key]: value };
    if (key === "kw") next.kwp = ""; // DC size follows the new kW, so the panel count recalculates
    if (key === "panelBrand" && ["MNRE approved", "Tata Approved"].includes(next.bosTxt)) next.bosTxt = value === "TATA" ? "Tata Approved" : "MNRE approved";
    return { ...cur, state: next };
  });
  const choose = (key, value) => setProposal((cur) => ({ ...cur, state: setKey({ ...cur.state }, key, value) }));
  const pick = (product) => setProposal((cur) => { const next = { ...cur.state }; applyProduct(next, product); return { ...cur, state: next }; });
  const input = (key, extra = {}) => ({ className: "field", value: s[key] ?? "", onChange: (event) => upd(key, event.target.value), ...extra });
  // Additional Cash Receipt (Loan and Subsidy Cheque only): cash the customer also pays on top of the bank loan / the subsidy
  // cheques. It is kept in the proposal state and written as one more line of the payment terms.
  const ADD_CASH = "Additional cash receipt";
  const withoutAddCash = (text) => String(text ?? "").split("\n").filter((line) => !line.startsWith(ADD_CASH)).join("\n").trimEnd();
  const setAddCash = (on, amount) => setProposal((cur) => {
    const base = withoutAddCash(cur.state.payTxt);
    const line = `${ADD_CASH}${Number(amount) > 0 ? ` of ₹${Number(amount).toLocaleString("en-IN")}` : ""}: paid in cash to Accounts and a receipt is given.`;
    return { ...cur, state: { ...cur.state, addCash: on ? "yes" : "", addCashAmt: on ? amount : "", payTxt: on ? `${base}\n${line}` : base } };
  });
  const area = (key, rows = 4) => ({ className: "w-full rounded-[10px] border border-[#d9e0e6] px-3 py-2 text-sm outline-none transition hover:border-[#b9c4cd] focus:border-brand focus:shadow-[0_0_0_3px_rgba(47,168,154,0.18)]", rows, value: s[key] ?? "", onChange: (event) => upd(key, event.target.value) });

  const list = useMemo(() => filtered({ ...s, q: "" }, false), [s.seg, s.sys, s.region, s.dcr, s.kwF, s.brandF, s.plist]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = useMemo(() => filtered({ ...s, q: "" }, true), [s.seg, s.sys, s.region, s.dcr, s.kwF, s.brandF, s.plist]); // eslint-disable-line react-hooks/exhaustive-deps
  const brands = [...new Set(list.map((item) => item.brand))].filter(Boolean).sort();
  const sizes = [...new Set(list.map((item) => item.kw))].sort((a, b) => a - b);
  const large = p?.comm;
  const mismatch = sizeMismatch(c);
  const phaseTxt = s.phase === "3ph" ? "3 Phase" : "1 Phase";
  const batReady = c.hyb && !c.bn;
  const sa = structAdder(p, s.structType);
  const ea = earthAdder(p, s.earthType);
  const sysWord = c.hyb ? (batReady ? "On-Grid (battery-ready)" : "Hybrid") : "On-Grid";
  const ml = s.plist === "ML";
  void phaseTxt;

  const meta = [p ? (c.ml ? "Market List (ML)" : "Company List (CL)") : "Custom rate", s.seg, s.sys, s.dcr, s.region === "Chhattisgarh" ? "CG" : "Odisha", large ? (NDCR_STRUCT[s.structType] || s.structType) : s.structType, `${s.earthType} earthing`];
  if (c.fin) meta.push(`EMI ₹${inr(c.fin.emi)}`);
  meta.push(`payback ${c.payback.toFixed(2)} yr`);

  // The Product code dropdown lists the whole price list, whatever the filters say. Picking one sets the filters to that product.
  const words = search.term.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const suggestions = search.open
    ? PRODUCTS.filter((item) => { const text = `${item.c} ${item.m} ${item.desc} ${item.seg} ${item.st ?? ""}`.toLowerCase(); return words.every((word) => text.includes(word)); })
    : [];
  function pickSuggestion(item) {
    const typed = search.term.trim().toLowerCase();
    setSearch(CLOSED);
    setProposal((cur) => {
      const next = { ...cur.state, seg: item.seg, sys: item.sys, dcr: item.dcr, region: item.st || cur.state.region, brandF: "", kwF: "", q: "" };
      if (typed && item.m.toLowerCase().includes(typed) && !item.c.toLowerCase().includes(typed)) next.plist = "ML"; // a Market List code was typed
      if (item.seg !== cur.state.seg) next.tariff = item.seg === "Domestic" ? 7.5 : 8;
      applyProduct(next, item);
      return { ...cur, state: next };
    });
  }
  function searchKey(event) {
    if (event.key === "Escape" && search.open) { event.preventDefault(); event.stopPropagation(); return setSearch(CLOSED); }
    if (event.key === "Enter") { event.preventDefault(); if (suggestions[search.at]) pickSuggestion(suggestions[search.at]); return; }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const at = Math.max(0, Math.min(suggestions.length - 1, search.at + (event.key === "ArrowDown" ? 1 : -1)));
    setSearch((cur) => ({ ...cur, at }));
    document.getElementById(`product-suggestion-${at}`)?.scrollIntoView({ block: "nearest" });
  }

  async function findMap(chosen) {
    const raw = String(s.locLink || "").trim() || String(s.addr || "").trim();
    if (!raw && !chosen) return setMapNote("Type the place name, a Maps link or coordinates first.");
    try {
      setBusy("map");
      let found = chosen;
      const loc = siteLoc(raw);
      if (!found && loc && loc.lat != null) found = { lat: loc.lat, lng: loc.lng, name: "" };
      if (!found) {
        setMapNote("Searching...");
        const results = await geoSearch(raw);
        if (!results.length) { setBusy(""); return setMapNote(`"${raw}" was not found. Add the tehsil / district too, or paste coordinates from Google Maps.`); }
        if (results.length > 1) { setBusy(""); setMapNote(`${results.length} places found. Choose the right one:`); return setMapChoices(results); }
        found = results[0];
      }
      setMapChoices([]);
      setMapNote("Building the map...");
      const dataUrl = await buildMap(found.lat, found.lng, 15);
      const blob = await (await fetch(dataUrl)).blob();
      const url = await uploadImage(new File([blob], "location-map.jpg", { type: "image/jpeg" }));
      setLl({ lat: "", lng: "" });
      setProposal((cur) => ({ media: { ...cur.media, map: url }, state: { ...cur.state, locLink: `${found.lat.toFixed(6)}, ${found.lng.toFixed(6)}` } }));
      setMapNote(`Map added${found.name ? `: ${found.name}` : ""}. If the pin is wrong, paste exact coordinates from Google Maps and search again.`);
    } catch {
      setMapNote("The map could not load. Check the internet, or upload a screenshot of the location instead.");
    }
    setBusy("");
  }

  // Current location of this device (browser permission), then the map is built and the coordinates are saved.
  function useCurrentLocation() {
    if (!navigator.geolocation) return setMapNote("This browser cannot give the current location. Paste the latitude and longitude instead.");
    setBusy("geo");
    setMapNote("Getting the current location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => { setBusy(""); findMap({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: "current location" }); },
      () => { setBusy(""); setMapNote("Location permission was not given. Allow it in the browser, or paste the latitude and longitude."); },
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }
  // Latitude / Longitude boxes: typing a number sets that part; pasting "lat, long" or a Maps link into either box fills both.
  function setCoord(which, text) {
    const both = siteLoc(text);
    if (both && both.lat != null && (/[,;\s]/.test(text.trim()) || /https?:/i.test(text))) {
      setLl({ lat: "", lng: "" });
      upd("locLink", `${both.lat.toFixed(6)}, ${both.lng.toFixed(6)}`);
      return findMap({ lat: both.lat, lng: both.lng, name: "" }); // the Project Location map follows the pasted coordinates
    }
    const next = { ...(ll.lat === "" && ll.lng === "" && loc?.lat != null ? { lat: String(loc.lat), lng: String(loc.lng) } : ll), [which]: text };
    setLl(next);
    const a = Number(next.lat), b = Number(next.lng);
    if (next.lat !== "" && next.lng !== "" && Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180) upd("locLink", `${a}, ${b}`);
  }

  async function uploadImage(file) {
    const body = new FormData();
    body.append("file", file);
    body.append("folder", "Quotations");
    const response = await fetch("/api/upload", { method: "POST", body });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Upload failed");
    return data.url;
  }
  async function upload(kind, event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      setBusy(kind);
      const picture = file.type === "application/pdf" ? await pdfFirstPageImage(file).catch(() => { throw new Error("Could not read this PDF"); }) : file;
      const url = await uploadImage(picture);
      setProposal((cur) => ({ ...cur, media: { ...cur.media, [kind]: url } }));
    } catch (error) { setMapNote(error.message); }
    setBusy("");
  }

  const loc = siteLoc(s.locLink);
  const listPrice = (item) => priceOf(s, item) + (item.comm ? structAdder(item, s.structType) || 0 : 0);
  const acAll = AC_SIZES.includes(s.acSize) || !s.acSize ? AC_SIZES : [...AC_SIZES, s.acSize];

  return (
    <div className="space-y-3">
      {/* Price summary, like the studio's "quote ticket" */}
      <div className="rounded-2xl bg-slate-900 p-4 text-white shadow-sm">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-sm font-bold tracking-wide text-amber-300">{p ? codeOf(s, p) + (c.wi ? "-WI" : "") + (c.man ? " · MANUAL PRICE" : "") : "CUSTOM"}</span>
          <span className="text-xs text-slate-300">{p ? p.desc : `${kwStr(c.kw)} kW · from rate`}</span>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-3">
          <div><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Gross incl. GST</div><div className="text-xl font-bold">₹{inr(c.grand)}</div></div>
          <div><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Subsidy</div><div className="text-xl font-bold text-emerald-300">{c.subsidy ? `−₹${inr(c.subsidy)}` : "—"}</div></div>
          <div><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Customer net</div><div className="text-xl font-bold text-amber-300">₹{inr(c.net)}</div></div>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{meta.map((m, i) => <span key={`${m}-${i}`} className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${i === 0 || i === meta.length - 1 ? "bg-amber-300 text-slate-900" : "bg-white/10 text-slate-200"}`}>{m}</span>)}</div>
      </div>

      {/* The price can always be typed by hand. With a price-list product, blank keeps the list rate. */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <Field label="Price ₹ (GST included)">
          <input className="field" type="number" min="0" step="1" inputMode="numeric"
            value={p ? s.manPrice ?? "" : s.priceMode === "total" ? s.rate ?? "" : ""}
            placeholder={p ? `blank = list rate ₹${inr(listPrice(p))}` : "Type the final amount"}
            onChange={(event) => {
              const value = event.target.value;
              if (p) upd("manPrice", value);
              else setProposal((cur) => ({ ...cur, state: { ...cur.state, priceMode: "total", rate: value } }));
            }} />
        </Field>
        <p className="mt-1.5 text-xs text-slate-500">
          {c.man ? `Your price ₹${inr(c.man)}${c.extras ? ` + extras ₹${inr(c.extras)} = ₹${inr(c.grand)}` : ""}. Clear it to return to the list rate.`
            : p ? "Leave blank to use the price list rate." : `Total in the quotation: ₹${inr(c.grand)}`}
        </p>
      </div>

      <Section n="1" title="Choose the system" right={`${list.length} products`} open>
        <Legend>Price list</Legend>
        <Chips value={s.plist} options={[["CL", "Company List (CL)"], ["ML", "Market List (ML)"]]} onPick={(v) => choose("plist", v)} />
        <Hint>CL = Company List (no commission). ML = Market List (commission included, CL + ₹10,000).</Hint>
        <Grid cols={4}>
          <div><Legend>Category</Legend><Chips value={s.seg} options={[["Domestic", "Domestic"], ["Commercial", "Commercial"]]} onPick={(v) => choose("seg", v)} /></div>
          <div><Legend>System type</Legend><Chips value={s.sys} options={[["On-Grid", "On-Grid"], ["Hybrid", "Hybrid"]]} onPick={(v) => choose("sys", v)} /></div>
          <div><Legend>State / Discom</Legend><Chips value={s.region} options={[["Chhattisgarh", "Chhattisgarh"], ["Odisha", "Odisha"]]} onPick={(v) => choose("region", v)} /></div>
          <div><Legend>Panel</Legend><Chips value={s.dcr} options={[["DCR", "DCR"], ["NDCR", "NDCR"]]} onPick={(v) => choose("dcr", v)} /></div>
        </Grid>
        <Legend>Brand</Legend>
        <Chips value={s.brandF} options={[["", "All"], ...brands.map((b) => [b, b])]} onPick={(v) => choose("brandF", v)} />
        <Grid>
          <Field label="Size filter">
            <select className="field" value={s.kwF} onChange={(event) => upd("kwF", event.target.value)}>
              <option value="">All sizes</option>
              {sizes.map((k) => <option key={k} value={k}>{k} kW</option>)}
            </select>
          </Field>
          <div className="col-span-2" onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setSearch(CLOSED); }}>
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Product code</span>
            <button type="button" className="field flex items-center justify-between gap-3 text-left" aria-haspopup="listbox" aria-expanded={search.open}
              onMouseDown={(event) => event.preventDefault()} onClick={() => setSearch((cur) => (cur.open ? CLOSED : { open: true, at: 0, term: "" }))}>
              {p ? <span className="min-w-0 truncate font-mono text-[13px] font-bold">{codeOf(s, p)}</span> : <span className="text-slate-400">Select product code</span>}
              <span className="flex shrink-0 items-center gap-2">
                {p && <span className="font-mono text-sm font-bold">₹{inr(listPrice(p))}</span>}
                <ChevronDown size={16} className={`text-slate-400 transition ${search.open ? "rotate-180" : ""}`} />
              </span>
            </button>
            {p && <span className="mt-1 block text-xs text-slate-500">{p.desc}</span>}
            {search.open && (
              <div className="mt-1.5 overflow-hidden rounded-xl border border-brand bg-white shadow-lg">
                <div className="border-b border-slate-100 p-2">
                  <input autoFocus className="field" value={search.term} placeholder="Search code or name, e.g. CTPR1030, Tata 5 kW" autoComplete="off" role="combobox" aria-expanded aria-controls="product-suggestions" aria-label="Search product code"
                    onChange={(event) => setSearch({ open: true, at: 0, term: event.target.value })} onKeyDown={searchKey} />
                  <div className="mt-1.5 text-[11px] font-semibold text-slate-400">{suggestions.length} of {PRODUCTS.length} product codes</div>
                </div>
                <div id="product-suggestions" role="listbox" className="max-h-72 overflow-auto" onMouseDown={(event) => event.preventDefault()}>
                  {suggestions.map((item, index) => (
                    <button key={item.c} id={`product-suggestion-${index}`} type="button" role="option" aria-selected={item.c === p?.c} onClick={() => pickSuggestion(item)}
                      className={`flex w-full items-start justify-between gap-3 px-3 py-2 text-left hover:bg-brand-50 ${index === search.at || item.c === p?.c ? "bg-brand-50" : ""}`}>
                      <span className="min-w-0">
                        <span className="block font-mono text-[13px] font-bold">{codeOf(s, item)}</span>
                        <span className="block text-xs text-slate-500">{item.desc} · {item.seg} {item.dcr}{item.st ? ` · ${item.st}` : ""}</span>
                      </span>
                      <span className="shrink-0 font-mono text-sm font-bold">₹{inr(listPrice(item))}</span>
                    </button>
                  ))}
                  {suggestions.length === 0 && <div className="p-3 text-center text-sm text-slate-500">No product code matches.</div>}
                </div>
              </div>
            )}
          </div>
        </Grid>
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span>{shown.length ? `${shown.length} products found · ${ml ? "Market List (ML)" : "Company List (CL)"}` : ""}</span>
          <button type="button" className="font-semibold text-brand-dark hover:underline" onClick={() => setProposal((cur) => ({ ...cur, state: { ...cur.state, prodCode: "", priceMode: "total", rate: compute(cur.state).grand, structAdd: "0", earthAdd: "0" } }))}>Custom (no price list)</button>
        </div>
        <div className="grid max-h-80 gap-1.5 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-1.5">
          {shown.length === 0 && <div className="p-4 text-center text-sm text-slate-500">{s.seg === "Commercial" && s.dcr === "DCR" ? "The price list has no Commercial DCR product. Use Custom and enter the rate." : s.seg === "Domestic" && s.dcr === "NDCR" ? "The price list has no Domestic NDCR product. Use Custom and enter the rate." : "No product matches. Change the filters or use Custom."}</div>}
          {shown.slice(0, 150).map((item) => (
            <button key={item.code} type="button" onClick={() => pick(item)}
              className={`grid grid-cols-[1fr_auto] gap-x-3 rounded-xl border bg-white p-2.5 text-left transition ${item.code === s.prodCode ? "border-brand shadow-[0_0_0_3px_rgba(47,168,154,0.18)]" : "border-slate-200 hover:border-brand"}`}>
              <span className="font-mono text-[13px] font-bold">{codeOf(s, item)}</span>
              <span className="row-span-2 self-center text-right font-mono text-sm font-bold">₹{inr(listPrice(item))}{item.sub ? <i className="block text-[10.5px] font-semibold not-italic text-emerald-600">net ₹{inr(priceOf(s, item) - item.sub)}</i> : null}</span>
              <span className="text-xs text-slate-500">{item.desc}</span>
              <span className="col-span-2 mt-1 flex flex-wrap gap-1">
                {[item.brand, item.comm ? NDCR_STRUCT[s.structType] || "Ground Mount / RCC Ballast" : null, item.phase, item.ptxt || `${item.panels} × ${item.pwatt}Wp`, item.units ? `~${inr(item.units)} units/mo` : null, item.tadd ? "Tata +₹4,000/kWp" : null, item.tag].filter(Boolean).map((tag) => <span key={tag} className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10.5px] font-semibold text-brand-dark">{tag}</span>)}
              </span>
            </button>
          ))}
        </div>
      </Section>

      <Section n="2" title="Customer & site" open>
        <Grid>
          <Field label={<>Ref. No. <span className="text-rose-500">*</span> <span className="font-normal text-slate-400">(automatic)</span></>}><input {...input("ref", { readOnly: true, placeholder: "Made automatically", className: "field bg-slate-50 font-mono" })} /></Field>
          <Field label="Date"><input className="field" type="date" value={s.date || ""} onChange={(event) => upd("date", event.target.value)} /></Field>
          <Field label={<>Customer / organisation (For,){walkIn && <span className="text-rose-500"> *</span>}</>} className="col-span-2"><input {...input("cust")} /></Field>
          <Field label="Contact person (To, ... Ji)"><input {...input("contact")} placeholder="blank = customer name" /></Field>
          <Field label={<>Mobile{walkIn && <span className="text-rose-500"> *</span>}</>}><input {...input("phone")} /></Field>
          <Field label={<>Village <span className="text-rose-500">*</span></>} className="col-span-2"><input {...input("village")} placeholder="Village name" /></Field>
          <Field label={<>Address / location{walkIn && <span className="text-rose-500"> *</span>}</>} className="col-span-2"><input {...input("addr")} /></Field>
          <div className="col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-slate-700">Payment mode (carried to the case)</span>
            {/* Payment mode and, right after it in the same row, the optional Additional Cash Receipt amount (Loan and Subsidy Cheque only). */}
            <div className="flex flex-wrap items-end gap-3">
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Payment mode">
                {modeOptions.map((mode) => (
                  <label key={mode} className={`flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition ${paymentMode === mode ? "border-brand bg-brand-50 text-brand-dark" : "border-slate-200 bg-white text-slate-600 hover:border-brand/60"}`}>
                    <input type="radio" name="proposal-payment-mode" value={mode} checked={paymentMode === mode} className="h-4 w-4 accent-[var(--color-brand)]"
                      onChange={() => { onPaymentMode(mode); if (mode === "Cash" && s.addCash) setAddCash(false, ""); }} />
                    {mode}
                  </label>
                ))}
              </div>
              {["Loan", "Subsidy Cheque"].includes(paymentMode) && (
                <label className="block w-48 max-w-full">
                  <span className="mb-1 block text-xs font-medium text-slate-500">Additional Cash Receipt ₹ <span className="text-slate-400">(optional)</span></span>
                  <input className="field" type="number" min={0} value={s.addCashAmt ?? ""} placeholder="Cash amount" onChange={(event) => setAddCash(Number(event.target.value) > 0, event.target.value)} />
                </label>
              )}
            </div>
            {["Loan", "Subsidy Cheque"].includes(paymentMode) && (
              <p className="mt-1.5 text-xs text-slate-500">
                On a large bill a smaller loan can be taken and the rest paid in cash, for example a loan of ₹2,00,000 and the remaining amount as cash.
                {paymentMode === "Loan" && Number(s.addCashAmt) > 0 && c.grand > 0 ? ` Cash ₹${Number(s.addCashAmt).toLocaleString("en-IN")} · the rest, about ₹${Math.max(0, Math.round(c.grand - Number(s.addCashAmt))).toLocaleString("en-IN")}, through the bank loan.` : ""}
              </p>
            )}
          </div>
        </Grid>
        <Field label="Site location: place name, Maps link or lat, long">
          <div className="flex gap-2">
            <input {...input("locLink")} placeholder="Arjunda, Saraipali  or  21.33456, 82.98765  or a Maps link" onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); findMap(); } }} />
            <button type="button" disabled={busy === "map"} onClick={() => findMap()} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg border border-brand px-3 text-sm font-semibold text-brand-dark hover:bg-brand-50 disabled:opacity-60"><MapPin size={15} />{busy === "map" ? "Searching..." : "Find & add map"}</button>
          </div>
        </Field>
        <Grid>
          <Field label="Latitude"><input className="field" inputMode="decimal" placeholder="21.33456" value={ll.lat !== "" || ll.lng !== "" ? ll.lat : loc?.lat != null ? String(loc.lat) : ""} onChange={(event) => setCoord("lat", event.target.value)} /></Field>
          <Field label="Longitude"><input className="field" inputMode="decimal" placeholder="82.98765" value={ll.lat !== "" || ll.lng !== "" ? ll.lng : loc?.lng != null ? String(loc.lng) : ""} onChange={(event) => setCoord("lng", event.target.value)} /></Field>
        </Grid>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy === "geo" || busy === "map"} onClick={useCurrentLocation} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 hover:border-brand hover:text-brand-dark disabled:opacity-60"><MapPin size={15} />{busy === "geo" ? "Locating..." : "Use current location"}</button>
        </div>
        <Hint>Paste lat, long or a Google Maps link into either box and both fill. Find & add map saves these coordinates with the quotation.</Hint>
        {mapNote && <Hint>{mapNote}</Hint>}
        {mapChoices.length > 0 && <div className="grid gap-1.5">{mapChoices.map((choice) => <button key={`${choice.lat}-${choice.lng}`} type="button" onClick={() => findMap(choice)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-xs hover:border-brand">{choice.name}</button>)}</div>}
        <Hint>{loc ? (loc.lat != null ? `Location found: ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}. The Project Location page shows a QR and link.` : "Link added. The Project Location page shows a QR and link.") : "Type the place name (or a Google Maps link / coordinates) and press Find. If empty, the address above is searched."}</Hint>
      </Section>

      <Section n="3" title="Structure, earthing & cable">
        <Legend>{large ? "Structure type (NDCR list rate, GST included)" : "Structure"}</Legend>
        <Chips value={s.structType} onPick={(v) => choose("structType", v)}
          options={STRUCTS.filter((st) => !large || NDCR_STRUCT[st.k]).map((st) => {
            const add = structAdder(p, st.k);
            if (large) return [st.k, NDCR_STRUCT[st.k], `₹${inr(priceOf(s, p) + add)}`];
            return [st.k, st.k, add === null ? (p ? "₹ ?" : "") : add ? `${add > 0 ? "+" : "−"}${inr(Math.abs(add))}` : ""];
          })} />
        <Grid cols={3}>
          <Field label="Sub type (BOM)"><input {...input("structSub")} list="proposal-sub" /></Field>
          <Field label="Material"><input {...input("structMat")} /></Field>
          <Field label="Structure extra ₹"><input {...input("structAdd", { type: "number", placeholder: sa === null ? "0" : String(sa) })} /></Field>
          <Field label="Length"><input {...input("structLen")} /></Field>
          <Field label="Width"><input {...input("structWid")} /></Field>
        </Grid>
        <datalist id="proposal-sub">{["Ground Mount/ RCC Roof", "RCC Ballast", "RCC Roof – Fixed Structure", "Elevated Residential Option - 2 mtr", "Elevated Residential Option - 3 mtr", "Tin Shed / Sheet Roof", "Ground Mount", "Carport"].map((o) => <option key={o} value={o} />)}</datalist>
        <Hint>{large ? (c.man ? "A manual price is set, so the structure does not change the rate." : `List rate: ₹${inr(priceOf(s, p) + (sa || 0))}`) : p ? (sa === null ? `The price list has no rate for ${s.structType}. Enter the extra ₹ yourself.` : `Price list: ${sa >= 0 ? "+" : "−"}₹${inr(Math.abs(sa))}`) : ""}</Hint>
        <Legend>Earthing</Legend>
        <Chips value={s.earthType} onPick={(v) => choose("earthType", v)} options={EARTHS.map((e) => { const add = earthAdder(p, e.k); return [e.k, e.k, add === null ? (p ? "₹ ?" : "") : add ? `+${inr(add)}` : ""]; })} />
        <Grid>
          <Field label="Earthing extra ₹"><input {...input("earthAdd", { type: "number", placeholder: ea === null ? "0" : String(ea) })} /></Field>
          <Field label="Earthing cable"><input {...input("ecTxt2")} list="proposal-ec" /></Field>
        </Grid>
        <datalist id="proposal-ec">{["Multicore 16 Sqmm", "Copper 4 Sqmm", "GI Strip 25x3 mm", "Aluminium 16 Sqmm"].map((o) => <option key={o} value={o} />)}</datalist>
        <Legend>AC cable</Legend>
        <Chips value={s.acSize} onPick={(v) => upd("acSize", v)} options={acAll.map((a) => [a, a.replace(" Sqmm", "")])} />
        <Chips value={s.acMat} onPick={(v) => upd("acMat", v)} options={[["Copper", "Copper"], ["Aluminium", "Aluminium"]]} />
        <Grid cols={3}>
          <Field label="AC cable size (type a new one)"><input {...input("acSize")} /></Field>
          <Field label="AC brand"><input {...input("acBrand")} list="proposal-cab" /></Field>
          <Field label="AC extra ₹"><input {...input("acAdd", { type: "number", placeholder: "0" })} /></Field>
          <Field label="Other extra ₹"><input {...input("otherAdd", { type: "number", placeholder: "0" })} /></Field>
          <Field label="DC cable" className="col-span-2"><input {...input("dcTxt2")} /></Field>
        </Grid>
        <datalist id="proposal-cab">{["Havells", "Polycab", "KEI", "Finolex"].map((o) => <option key={o} value={o} />)}</datalist>
      </Section>

      {c.hyb && (
        <Section n="4" title="Battery (Hybrid)" open>
          <Chips value={s.batType} onPick={(v) => upd("batType", v)} options={[["Li-ion", "Li-ion"], ["Lead Acid", "Lead Acid"]]} />
          <Grid cols={3}>
            <Field label="No. of battery"><input {...input("batCount", { type: "number", min: 0 })} /></Field>
            <Field label="Volt (each)"><input {...input("batVolt", { type: "number" })} /></Field>
            <Field label="AH (each)"><input {...input("batAh", { type: "number" })} /></Field>
            <Field label="Battery warranty"><input {...input("batWar", { placeholder: "e.g. 60 months" })} /></Field>
            <Field label="Max load on battery"><input {...input("batMax", { placeholder: "e.g. 3 kW" })} /></Field>
          </Grid>
          <Hint>{c.bn ? `${s.batCount} × ${s.batVolt}V × ${s.batAh}Ah ÷ 1000 = ${Math.round(c.kwh * 100) / 100} kWh. ${s.batType} usable ${Math.round(c.dod * 100)}% → 1 kW load for about ${Math.round(c.usable * 10) / 10} hours.` : "Battery-ready inverter. Enter the number of batteries to add a battery bank."}</Hint>
        </Section>
      )}

      <Section n="5" title="Plant, panel, inverter & price">
        <Grid cols={3}>
          <Field label="Plant capacity (kW)"><input {...input("kw", { type: "number", step: "0.01" })} /></Field>
          <Field label="DC capacity (kWp)"><input {...input("kwp", { type: "number", step: "0.001", placeholder: `auto = ${kwStr(c.kw)}` })} /></Field>
          <Field label="Phase">
            <select className="field" value={s.phase} onChange={(event) => upd("phase", event.target.value)}><option value="1ph">1 Phase</option><option value="3ph">3 Phase</option></select>
          </Field>
          <Field label="Panel brand">
            <select className="field" value={s.panelBrand} onChange={(event) => upd("panelBrand", event.target.value)}>{BASE_BRANDS.filter((b) => b.panel).map((b) => <option key={b.name} value={b.name}>{BRAND_LABEL[b.name] || b.name}</option>)}</select>
          </Field>
          <Field label="Cell type"><input {...input("cellType")} list="proposal-cell" /></Field>
          <Field label="Panel Wp"><input {...input("wp", { type: "number" })} /></Field>
          <Field label="Modules"><input {...input("modules", { type: "number", placeholder: `auto = ${s.modules !== "" ? c.autoMods : c.modules}` })} /></Field>
          <Field label="Inverter brand">
            <select className="field" value={s.invBrand} onChange={(event) => upd("invBrand", event.target.value)}>{BASE_BRANDS.filter((b) => b.inv).map((b) => <option key={b.name} value={b.name}>{BRAND_LABEL[b.name] || b.name}</option>)}</select>
          </Field>
          <Field label="Inverter model"><input {...input("invModel")} /></Field>
          <Field label="No. of inverters"><input {...input("invCount", { type: "number", min: 1 })} /></Field>
          <Field label="Inverter warranty"><input {...input("invWar")} /></Field>
          <Field label="Panel warranty"><input {...input("panelWar")} /></Field>
          <Field label="GST %"><input {...input("gst", { type: "number", step: "0.01" })} /></Field>
        </Grid>
        <datalist id="proposal-cell">{["TopCon BiFacial", "TopCon", "N-Type BiFacial", "P-Type Mono PERC", "Bifacial Monoperc", "Mono PERC"].map((o) => <option key={o} value={o} />)}</datalist>
        {p?.wi && (<><Legend>Inverter option (Waaree kit)</Legend><Chips value={s.wiOn} onPick={(v) => choose("wiOn", v)} options={[["off", "Standard (Polycab / Deye)"], ["on", "Waaree inverter", `+${inr(p.wi)}`]]} /></>)}
        {!p && (
          <Grid>
            <Field label="Price entry">
              <select className="field" value={s.priceMode} onChange={(event) => upd("priceMode", event.target.value)}><option value="total">Final amount (GST included)</option><option value="perkw">Per kW rate (without GST)</option></select>
            </Field>
            <Field label={s.priceMode === "total" ? "Final amount ₹ (GST included)" : "Per kW rate ₹ (without GST)"}><input {...input("rate", { type: "number", step: "0.01" })} /></Field>
          </Grid>
        )}
        <Hint>
          {c.man ? `Manual price ₹${inr(c.man)} (GST included)${c.extras ? ` + extras ₹${inr(c.extras)}` : ""} = ₹${inr(c.grand)}. Clear it to return to the list rate.`
            : p ? `${c.ml ? "Market List" : "Company List"} rate ₹${inr(priceOf(s, p) + (p.comm ? c.sa : 0))}${c.extras - (p.comm ? c.sa : 0) ? ` + extras ₹${inr(c.extras - (p.comm ? c.sa : 0))}` : ""} = ₹${inr(c.grand)} · per kW (without GST) ₹${inr(c.perKw, 2)}. Choose Custom to change the rate.`
            : `Custom rate · per kW (without GST) ₹${inr(c.perKw, 2)} · Grand total ₹${inr(c.grand)}`}
        </Hint>
        {mismatch && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <b>The size and the rate do not match.</b> You entered {kwStr(c.kwp)} kWp, but the rate is still {codeOf(s, p)} ({p.kwp} kWp): ₹{inr(c.grand)}. Enter the price in the Price box at the top, or pick the list size:
            <div className="mt-2 flex flex-wrap gap-1.5">{mismatch.near.map((item) => <button key={item.code} type="button" onClick={() => pick(item)} className="rounded-full border border-rose-200 bg-white px-2.5 py-1 font-semibold hover:border-rose-400">{item.kwp} kWp · {item.kw} kW inverter · ₹{inr(priceOf(s, item) + (structAdder(item, s.structType) || 0))}</button>)}</div>
          </div>
        )}
      </Section>

      <Section n="6" title="Subsidy, finance & notes">
        <Legend>Subsidy</Legend>
        <Chips value={s.subsidyOn} onPick={(v) => upd("subsidyOn", v)} options={[["auto", "Auto (Domestic + DCR)"], ["on", "Always"], ["off", "No"]]} />
        <Grid>
          <Field label="Central ₹"><input {...input("subCentral", { type: "number", placeholder: "auto" })} /></Field>
          <Field label="State ₹"><input {...input("subState", { type: "number", placeholder: "auto" })} /></Field>
        </Grid>
        <Hint>{c.subsidy ? `Applied: Central ₹${inr(c.cen)} + ${s.region} ₹${inr(c.stt)} = ₹${inr(c.subsidy)}. (CG: ₹78,000 + ₹30,000 · Odisha: ₹78,000 + ₹60,000, 3 kW and above)` : s.seg !== "Domestic" || s.dcr !== "DCR" ? "Subsidy applies only to Domestic + DCR. Not applied now." : "Subsidy is off."}</Hint>
        <Legend>Bank finance / EMI block (quotation page)</Legend>
        <Chips value={s.finOn} onPick={(v) => upd("finOn", v)} options={[["on", "Show"], ["off", "No"]]} />
        <Hint>{c.fin ? `Down payment ₹${inr(c.fin.dp)} · loan ₹${inr(c.fin.loan)} @ ${c.fin.roi}% · EMI ₹${inr(c.fin.emi)}/month (5 years) is shown on the quotation page.` : s.finOn !== "on" ? "The finance block is off." : "This product has no finance data in the price list (Commercial NDCR on-grid / Custom)."}</Hint>
        <Grid>
          <Field label="Expandable up to (kW)"><input {...input("expandKw", { type: "number", placeholder: "blank = no" })} /></Field>
          <Field label="Rooftop sq ft / kW"><input {...input("sqftKw", { type: "number" })} /></Field>
        </Grid>
        <Legend>Also on the document</Legend>
        <Chips value={s.suitOn} onPick={(v) => upd("suitOn", v)} options={[["on", "'Ideal for' box: show"], ["off", "No"]]} />
        <Chips value={s.gstSplitOn} onPick={(v) => upd("gstSplitOn", v)} options={[["on", "GST breakup: show"], ["off", "No"]]} />
        <Field label="Extra note (one line = one point)"><textarea {...area("noteTxt", 2)} /></Field>
      </Section>

      <Section n="7" title="Savings, warranty & timeline">
        <Grid cols={3}>
          <Field label="Units / kW / year"><input {...input("genKw", { type: "number" })} /></Field>
          <Field label="₹ per unit (average)"><input {...input("tariff", { type: "number", step: "0.01" })} /></Field>
          <Field label="Trees per unit"><input {...input("treeF", { type: "number", step: "0.00001" })} /></Field>
          <Field label="CO₂ tonnes / kW"><input {...input("co2F", { type: "number", step: "0.1" })} /></Field>
          <Field label="Chart">
            <select className="field" value={s.chartType} onChange={(event) => upd("chartType", event.target.value)}><option value="monthly">Monthly Savings</option><option value="bill25">25 years: bill before vs after</option></select>
          </Field>
          <Field label="Tariff increase %/yr"><input {...input("escal", { type: "number", step: "0.1" })} /></Field>
          <Field label="Project cost (Savings)"><input {...input("projCost", { type: "number", placeholder: "auto" })} /></Field>
          <Field label="Description line"><input {...input("descLine")} /></Field>
          <Field label="Cable brands"><input {...input("cable")} /></Field>
          <Field label="Panel performance (yrs)"><input {...input("wPerf")} /></Field>
          <Field label="Inverter (yrs)"><input {...input("wInv")} /></Field>
          <Field label="BOS (yrs)"><input {...input("wBos")} /></Field>
          <Field label="BOS items text"><input {...input("bosTxt")} list="proposal-bos" /></Field>
          <Field label="Design days"><input {...input("d1")} /></Field>
          <Field label="Supply days"><input {...input("d2")} /></Field>
          <Field label="Installation days"><input {...input("d3")} /></Field>
          <Field label="Commissioning days"><input {...input("d4")} /></Field>
          <Field label="Prepared by"><input {...input("prep")} /></Field>
          <Field label="Mobile"><input {...input("prepPhone")} /></Field>
          <Field label="Company" className="col-span-2"><input {...input("prepCo")} /></Field>
        </Grid>
        <datalist id="proposal-bos">{["MNRE approved", "Tata Approved", "ISI approved"].map((o) => <option key={o} value={o} />)}</datalist>
      </Section>

      <Section n="8" title="Location map & 3D design">
        {[["map", "Location photo / map (Project Location page)"], ["design", "3D design screenshot"]].map(([kind, label]) => (
          <div key={kind} className="flex items-center gap-3 rounded-xl border border-dashed border-slate-300 p-2">
            <div className="flex h-12 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {media[kind] ? <img src={media[kind]} alt="" className="h-full w-full object-cover" /> : <span className="text-[10px] text-slate-400">{kind === "map" ? "Default" : "None"}</span>}
            </div>
            <span className="min-w-0 flex-1 text-sm text-slate-600">{label}</span>
            {media[kind] && <button type="button" aria-label="Remove" onClick={() => setProposal((cur) => ({ ...cur, media: { ...cur.media, [kind]: null } }))} className="text-slate-400 hover:text-rose-600"><X size={16} /></button>}
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:border-brand hover:text-brand-dark">
              <Upload size={13} />{busy === kind ? "Uploading..." : "Upload"}
              <input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="hidden" onChange={(event) => upload(kind, event)} />
            </label>
            {camera && (
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:border-brand hover:text-brand-dark">
                <Camera size={13} />Camera
                <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(event) => upload(kind, event)} />
              </label>
            )}
          </div>
        ))}
        {loc?.lat != null && (
          <button type="button" disabled={busy === "map"} onClick={() => findMap({ lat: loc.lat, lng: loc.lng, name: "" })} className="inline-flex h-9 items-center gap-1.5 self-start rounded-lg border border-brand px-3 text-sm font-semibold text-brand-dark hover:bg-brand-50 disabled:opacity-60"><MapPin size={15} />{busy === "map" ? "Building..." : `Make map from ${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`}</button>
        )}
        {mapNote && <Hint>{mapNote}</Hint>}
        <Field label="3D design link (clickable in the PDF)"><input {...input("designLink")} placeholder="https://" /></Field>
        {s.designLink && !/^https?:\/\/\S+$/i.test(String(s.designLink).trim()) && <p className="text-xs text-rose-600">The link must start with http:// or https://</p>}
      </Section>

      <Section n="9" title="Texts, terms & bank details">
        <Field label="Key advantages"><textarea {...area("advTxt", 6)} /></Field>
        <Field label="Our scope"><textarea {...area("scopeTxt", 5)} /></Field>
        <Field label="Customer scope"><textarea {...area("custScopeTxt", 2)} /></Field>
        <Field label="Terms & Conditions"><textarea {...area("termsTxt", 6)} /></Field>
        <Field label="Payment terms"><textarea {...area("payTxt", 2)} /></Field>
        <Field label="Bank details (Label | Value)"><textarea {...area("bankTxt", 6)} /></Field>
        <button type="button" className="text-xs font-semibold text-brand-dark hover:underline" onClick={() => setProposal((cur) => ({ ...cur, state: { ...cur.state, ...Object.fromEntries(["advTxt", "scopeTxt", "custScopeTxt", "termsTxt", "payTxt", "bankTxt"].map((k) => [k, DEF[k]])) } }))}>Reset all texts to default</button>
      </Section>
    </div>
  );
}
