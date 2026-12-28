"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, Boxes, Link2, Plus, Search, Truck } from "lucide-react";
import * as T from "@/components/tableStyles";
import DropSelect from "@/components/Select";
import Modal from "@/components/Modal";
import TablePagination from "@/components/TablePagination";
import { MobileCard, MobileCardList, MobileCardSkeleton } from "@/components/MobileCards";
import { Button, DateCell, Pill, StatCard, Toast } from "@/components/ui";
import EntryModal from "@/components/ims/EntryModal";
import ItemModal from "@/components/ims/ItemModal";
import MatchModal from "@/components/ims/MatchModal";
import { dayText, num, postIms } from "@/components/ims/shared";
import { ENTRY_KINDS, STOCK_CATEGORIES } from "@/lib/imsRules";
import { useDebouncedValue } from "@/lib/useDebouncedValue";

// IMS (stock): what is in the store, every entry, what the Dispatch page took out, and the dispatched materials that still need an item.
const DASH = <span className="text-slate-300">—</span>;
const EMPTY = { rows: [], total: 0, page: 1, pages: 1 };
const STATE = { ok: ["green", "In stock"], low: ["amber", "Low stock"], out: ["red", "Out of stock"], new: ["gray", "No opening stock"] };
const TABS = [["stock", "Stock"], ["entries", "Entries"], ["dispatched", "Dispatched"], ["match", "To match"]];
const NOTHING = { stock: "No item yet", entries: "No stock entry yet", dispatched: "Nothing dispatched yet", match: "Every dispatched material is matched" };
const amountText = (n, unit) => <span className="tabular-nums">{num(n)} <span className="text-slate-400">{unit}</span></span>;

export default function ImsPage() {
  const [tab, setTab] = useState("stock");
  const [data, setData] = useState(EMPTY);
  const [summary, setSummary] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [popup, setPopup] = useState(null); // { type: "item" | "entry" | "match" | "cancel", ... }
  const [popupError, setPopupError] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [reload, setReload] = useState(0);
  const term = useDebouncedValue(q);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ tab, page: String(page), pageSize: String(pageSize) });
    if (term) params.set("q", term);
    if (tab === "stock" && category) params.set("category", category);
    if (tab === "stock" && state) params.set("state", state);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- a new tab / search / page starts a new request
    setLoading(true);
    setError("");
    fetch(`/api/ims?${params}`, { cache: "no-store", signal: controller.signal })
      .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? "Could not load the stock"); return j; })
      .then((j) => { setData(j); setLoading(false); })
      .catch((e) => { if (e.name !== "AbortError") { setError(e.message); setData(EMPTY); setLoading(false); } });
    return () => controller.abort();
  }, [tab, page, pageSize, term, category, state, reload]);

  // The numbers on top and the dropdown list are asked for once, and again only after something is saved (not on search or paging).
  useEffect(() => {
    const controller = new AbortController();
    const get = (query) => fetch(`/api/ims?${query}`, { cache: "no-store", signal: controller.signal }).then((r) => (r.ok ? r.json() : null));
    Promise.all([get("summary=1"), get("options=1")])
      .then(([s, o]) => { setSummary(s); setItems(o?.items ?? []); })
      .catch(() => {});
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const saved = (message) => { setPopup(null); setPopupError(""); setToast(message); setReload((n) => n + 1); };
  const openTab = (key) => { if (key === tab) return; setTab(key); setPage(1); setData((d) => ({ ...d, rows: [], total: 0 })); };
  const mayCancel = (r) => !r.cancelledAt && (summary?.me?.full || r.by === summary?.me?.name);
  const openLow = () => { openTab("stock"); setState("low"); setCategory(""); setPage(1); };
  const card = (label, value, sub, icon, onClick) => (
    <button type="button" onClick={onClick} disabled={!onClick} className="block h-full text-left transition-colors [&>div]:h-full enabled:hover:[&>div]:border-brand">
      <StatCard label={label} value={summary ? value : "–"} sub={sub} icon={icon} />
    </button>
  );
  const link = (label, onClick) => <button type="button" onClick={onClick} className="text-left font-medium text-slate-900 hover:text-brand-dark hover:underline">{label}</button>;
  const cancelButton = (r) => mayCancel(r) && <button type="button" className={T.ROW_BUTTON} onClick={() => { setPopupError(""); setPopup({ type: "cancel", row: r }); }}>Cancel entry</button>;
  const matchButton = (r) => <button type="button" className={T.ROW_BUTTON} onClick={() => setPopup({ type: "match", row: r })}>{r.status === "qty" ? "Enter quantity" : "Choose item"}</button>;
  const pill = ([color, label]) => <Pill color={color}>{label}</Pill>;

  // One list of columns per tab: [header, cell, options]. The first one is the row's title on a phone.
  const COLUMNS = {
    stock: [
      ["Item", (r) => link(r.name, () => setPopup({ type: "item", row: r }))],
      ["Category", (r) => r.category],
      ["In stock", (r) => <span className={r.inStock < 0 ? "font-medium text-rose-600" : "font-medium text-slate-900"}>{amountText(r.inStock, r.unit)}</span>, { num: true }],
      ["Status", (r) => pill(STATE[r.state])],
      ["Opening", (r) => num(r.opening), { num: true }],
      ["Purchased", (r) => num(r.purchased), { num: true }],
      ["Returned", (r) => num(r.returned), { num: true }],
      ["Dispatched", (r) => num(r.dispatched), { num: true }],
      ["Other out", (r) => num(r.otherOut), { num: true }],
      ["Low stock limit", (r) => (r.minQty ? num(r.minQty) : DASH), { num: true }],
      ["Minus from", (r) => dayText(r.startDate)],
    ],
    entries: [
      ["Item", (r) => <span className={`font-medium ${r.cancelledAt ? "text-slate-400 line-through" : "text-slate-900"}`}>{r.itemName}</span>],
      ["Type", (r) => ENTRY_KINDS[r.kind]],
      ["Quantity", (r) => <span className={r.cancelledAt ? "text-slate-400 line-through" : ""}>{r.kind === "out" ? "−" : "+"}{amountText(r.qty, r.unit)}</span>, { num: true }],
      ["Date", (r) => dayText(r.date)],
      ["Supplier", (r) => r.supplier || DASH],
      ["Bill No.", (r) => r.billNo || DASH, { mono: true }],
      ["Rate ₹", (r) => (r.rate == null ? DASH : num(r.rate)), { num: true }],
      ["Remark", (r) => (r.remark ? <span className="block max-w-[220px] truncate" title={r.remark}>{r.remark}</span> : DASH)],
      ["Entered by", (r) => r.by || DASH],
      ["Entered at", (r) => <DateCell value={r.at} />],
      ["", (r) => (r.cancelledAt ? <span title={`By ${r.cancelledBy}`}><Pill color="gray">Cancelled</Pill></span> : cancelButton(r)), { action: true }],
    ],
    dispatched: [
      ["Customer", (r) => <span className="font-medium text-slate-900">{r.customerName || r.caseId}</span>],
      ["Case ID", (r) => r.caseId, { mono: true }],
      ["BP SC Number", (r) => r.bpScNumber || DASH, { mono: true }],
      ["Item", (r) => r.itemName],
      ["Minused", (r) => amountText(r.qty, r.unit), { num: true }],
      ["Written in Dispatch", (r) => <span className="block max-w-[300px] truncate" title={`${r.name} — ${r.written}`}>{r.name}{r.written && ` — ${r.written}`}</span>],
      ["Dispatch date", (r) => dayText(r.date)],
      ["Submitted by", (r) => r.by || DASH],
    ],
    match: [
      ["Customer", (r) => <span className="font-medium text-slate-900">{r.customerName || r.caseId}</span>],
      ["Case ID", (r) => r.caseId, { mono: true }],
      ["Written in Dispatch", (r) => <span className="block max-w-[320px] truncate" title={r.name}>{r.name}</span>],
      ["Quantity", (r) => r.written || DASH],
      ["Needed", (r) => pill(r.status === "qty" ? ["amber", "Quantity"] : ["amber", "Stock item"])],
      ["Dispatch date", (r) => dayText(r.date)],
      ["", matchButton, { action: true }],
    ],
  };
  const columns = COLUMNS[tab];
  const actionColumn = columns.find((c) => c[2]?.action);
  const keyOf = (r) => `${tab}-${r.id}`;

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={T.PAGE_TITLE}>IMS (Stock)</h1>
        <div className="flex gap-2">
          <Button variant="ghost" type="button" onClick={() => setPopup({ type: "item" })}><Plus size={16} /> Add item</Button>
          <Button type="button" disabled={!items.length} onClick={() => setPopup({ type: "entry" })}><Plus size={16} /> Add stock entry</Button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card("Stock items", summary?.stock, summary?.notCounted ? `${summary.notCounted} without opening stock` : "All counted", Boxes, () => openTab("stock"))}
        {card("Low or out of stock", summary?.low, "Items at or below their limit", AlertTriangle, openLow)}
        {card("Dispatches, last 30 days", summary?.cases30, "Cases sent out", Truck, () => openTab("dispatched"))}
        {card("To match", summary?.match, "Materials not minused yet", Link2, () => openTab("match"))}
      </div>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className={T.CARD}>
        <div className={T.TABS} role="tablist">
          {TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} className={T.tabClass(tab === key)} onClick={() => openTab(key)}>
              {label}
              {summary && <span className={key === "match" && summary.match > 0 ? "rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-amber-800" : T.tabCount(tab === key)}>{summary[key]}</span>}
            </button>
          ))}
        </div>
        <div className={T.TOOLBAR}>
          <div className="flex flex-wrap items-center gap-3 max-md:w-full">
            <div className={T.SEARCH}>
              <Search size={16} />
              <input placeholder="Search" aria-label="Search stock" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className={T.SEARCH_INPUT} />
            </div>
            {tab === "stock" && (
              <>
                <DropSelect variant="dropdown" aria-label="Category" menuMinWidth={180} className="h-9 w-40 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
                  <option value="">All categories</option>{STOCK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </DropSelect>
                <DropSelect variant="dropdown" aria-label="Status" menuMinWidth={220} className="h-9 w-40 rounded-lg border border-slate-200 bg-white px-3 text-sm" value={state} onChange={(e) => { setState(e.target.value); setPage(1); }}>
                  <option value="">All statuses</option><option value="low">Low or out of stock</option><option value="ok">In stock</option><option value="new">No opening stock</option>
                </DropSelect>
              </>
            )}
          </div>
          {tab === "match" && summary?.noList > 0 && <div className="text-sm text-amber-700">{summary.noList} {summary.noList === 1 ? "dispatch has" : "dispatches have"} no Material List</div>}
        </div>
        <div className={T.TABLE_WRAP}>
          <table className={`${T.TABLE} hidden md:table`}>
            <thead><tr>{columns.map(([h, , o], i) => <th key={h || i} className={`${T.TH} ${o?.num ? "text-right" : ""}`}>{h}</th>)}</tr></thead>
            <tbody>
              {loading && Array.from({ length: 4 }).map((_, i) => <tr key={i}><td colSpan={columns.length} className="h-12 border-b border-slate-100 px-4"><div className="skeleton h-4 w-full max-w-[900px]" /></td></tr>)}
              {!loading && data.rows.map((r) => (
                <tr key={keyOf(r)} className={T.ROW}>
                  {columns.map(([h, cell, o], i) => <td key={h || i} className={`${T.TD} ${o?.num ? T.NUM : ""} ${o?.mono ? T.MONO : ""}`}>{cell(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <MobileCardSkeleton />}
          {!loading && data.rows.length > 0 && (
            <MobileCardList>
              {data.rows.map((r) => (
                <MobileCard key={keyOf(r)} title={columns[0][1](r)} fields={columns.slice(1).filter((c) => !c[2]?.action).map(([label, cell, o]) => ({ label, value: cell(r), mono: o?.mono }))} footer={actionColumn?.[1](r) || undefined} />
              ))}
            </MobileCardList>
          )}
          {!loading && !error && data.rows.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
              <Boxes size={24} />
              <div className="text-sm font-medium text-slate-700">{term || (tab === "stock" && (category || state)) ? "No matches" : NOTHING[tab]}</div>
            </div>
          )}
        </div>
        <TablePagination page={data.page || 1} pages={data.pages || 1} pageSize={pageSize} total={data.total} noun="rows" onPageChange={setPage} onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
      </div>
      {popup?.type === "item" && <ItemModal item={popup.row} onClose={() => setPopup(null)} onSaved={saved} />}
      {popup?.type === "entry" && <EntryModal items={items} onClose={() => setPopup(null)} onSaved={saved} />}
      {popup?.type === "match" && <MatchModal line={popup.row} items={items} onClose={() => setPopup(null)} onSaved={saved} />}
      {popup?.type === "cancel" && (
        <Modal open onClose={() => setPopup(null)} title="Cancel this entry?" maxWidth="max-w-md">
          <p className="text-sm text-slate-600">{ENTRY_KINDS[popup.row.kind]} of {num(popup.row.qty)} {popup.row.unit} {popup.row.itemName} will no longer count in the stock. It stays in the list as Cancelled.</p>
          {popupError && <p className="mt-3 text-sm font-medium text-rose-600">{popupError}</p>}
          <div className="mt-5 flex justify-end gap-3">
            <Button variant="ghost" type="button" onClick={() => setPopup(null)}>Keep entry</Button>
            <Button type="button" disabled={busy} onClick={async () => { setBusy(true); const r = await postIms({ action: "cancel", id: popup.row.id }); setBusy(false); if (r.error) setPopupError(r.error); else saved("Entry cancelled"); }}>Cancel entry</Button>
          </div>
        </Modal>
      )}
      <Toast message={toast} />
    </div>
  );
}
