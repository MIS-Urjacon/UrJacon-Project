"use client";

import { Fragment, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckSquare, ImageIcon, MessageCircle, Paperclip, RefreshCw, Search, UserRound } from "lucide-react";
import * as T from "@/components/tableStyles";
import Modal from "@/components/Modal";
import { Button, Pill, Toast } from "@/components/ui";

// ChatApp WhatsApp chats, read from ChatApp itself: the chat list on the left, the open chat on the right (one at a time on a phone).
// Nothing is sent to anyone; a chat becomes a lead only with "Add to Lead".
const TABS = [["all", "All"], ["new", "New numbers"], ["known", "In system"]];

async function load(query, signal) {
  const res = await fetch(`/api/chatapp?${query}`, { cache: "no-store", signal });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? "Could not load ChatApp");
  return json;
}

const phoneText = (p) => (p.length === 12 && p.startsWith("91") ? `+91 ${p.slice(2, 7)} ${p.slice(7)}` : `+${p}`);
const title = (r) => r.name || r.record?.name || phoneText(r.phone);

const timeOf = (value) => new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
const daysAgo = (value) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(value).setHours(0, 0, 0, 0)) / 86400000);
function dayText(value) {
  const ago = daysAgo(value);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return new Date(value).toLocaleDateString("en-IN", ago < 7 ? { weekday: "long" } : { day: "2-digit", month: "short", year: "2-digit" });
}

function record(r) {
  if (!r) return <Pill color="amber">New number</Pill>;
  if (r.kind === "case") return <Link href={`/case-timeline?case=${encodeURIComponent(r.id)}`} className="font-mono text-[12.5px] text-brand-dark hover:underline">{r.id}</Link>;
  if (r.kind === "lead") return <Link href={`/call-tracker?q=${encodeURIComponent(r.id)}`} className="font-mono text-[12.5px] text-brand-dark hover:underline">{r.id}</Link>;
  return <span className="font-mono text-[12.5px] text-slate-500">{r.id}</span>;
}

// The WhatsApp profile picture, or the first letter of the name.
function ChatAvatar({ chat, size = "h-11 w-11" }) {
  const [broken, setBroken] = useState(false);
  const letter = /\p{L}/u.exec(chat.name || chat.record?.name || "")?.[0];
  return (
    <span className={`flex ${size} shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50 text-base font-medium uppercase text-brand-dark`}>
      {chat.image && !broken
        // eslint-disable-next-line @next/next/no-img-element -- a picture on ChatApp's own server
        ? <img src={chat.image} alt="" loading="lazy" onError={() => setBroken(true)} className="h-full w-full object-cover" />
        : letter ?? <UserRound size={20} />}
    </span>
  );
}

const canBecomeLead = (r) => (!r.record || r.record.kind === "oldLead") && /^91[6-9]\d{9}$/.test(r.phone);
const ADD_MAX = 50;

// The chosen chats before they become leads: the name can be corrected, the remark is optional.
function AddLeads({ chats, onClose, onAdded }) {
  const [items, setItems] = useState(() => chats.map((c) => ({ chatId: c.id, phone: c.phone, name: c.name, remark: "" })));
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (id, key, value) => setItems((list) => list.map((x) => (x.chatId === id ? { ...x, [key]: value } : x)));

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/chatapp/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leads: items }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Could not add the leads");
      const done = json.results.filter((r) => r.id);
      const failed = json.results.filter((r) => r.error);
      onAdded(done, failed.length === 0);
      // Rows that were not added stay, with the reason.
      setErrors(Object.fromEntries(failed.map((r) => [r.chatId, r.error])));
      setItems((list) => list.filter((x) => failed.some((r) => r.chatId === x.chatId)));
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  }

  return (
    <Modal open onClose={onClose} title="Add to Lead" subtitle="Lead source: WhatsApp">
      <form onSubmit={submit} className="space-y-3">
        {items.map((x) => (
          <div key={x.chatId} className="space-y-2 rounded-xl border border-slate-200 p-3">
            <div className="font-mono text-[12.5px] text-slate-500">{phoneText(x.phone)}</div>
            <label className="block text-xs font-medium text-slate-600">Customer Name <span className="text-rose-500">*</span>
              <input className="field mt-1" required minLength={2} maxLength={120} value={x.name} onChange={(e) => set(x.chatId, "name", e.target.value)} />
            </label>
            <label className="block text-xs font-medium text-slate-600">Remark
              <input className="field mt-1" maxLength={1000} placeholder="Blank = the customer's last message" value={x.remark} onChange={(e) => set(x.chatId, "remark", e.target.value)} />
            </label>
            {errors[x.chatId] && <div className="text-sm font-medium text-rose-600">{errors[x.chatId]}</div>}
          </div>
        ))}
        <div className="flex flex-wrap items-center justify-end gap-3">
          {error && <span className="mr-auto text-sm font-medium text-rose-600">{error}</span>}
          <Button type="button" variant="ghost" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? "Adding..." : items.length > 1 ? `Add ${items.length} leads` : "Add lead"}</Button>
        </div>
      </form>
    </Modal>
  );
}

// The open chat. The list comes newest first; flex-col-reverse shows it oldest on top, starts at the bottom and keeps the place
// when older messages are added.
function Chat({ chat, canAdd, onBack, onAdd }) {
  const [messages, setMessages] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const add = async (cursor, signal) => {
    setLoading(true);
    setError("");
    try {
      const j = await load(`chat=${encodeURIComponent(chat.id)}${cursor ? `&next=${encodeURIComponent(cursor)}` : ""}`, signal);
      setMessages((list) => [...list, ...j.messages.filter((m) => !list.some((x) => x.id === m.id))]);
      setNext(j.next);
      setLoading(false);
    } catch (e) {
      if (e.name !== "AbortError") { setError(e.message); setLoading(false); }
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the chat was opened: ask for its messages
    add("", controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per opened chat
  }, []);

  const r = chat.record;
  const details = [["Lead source", "WhatsApp"], ["Village", r?.village], ["State", r?.state], ["BP SC Number", r?.bpScNumber]].filter(([, v]) => v);

  return (
    <>
      <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-3 py-2.5 sm:px-4">
        <button type="button" onClick={onBack} aria-label="Back to chats" className="-ml-1 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 md:hidden"><ArrowLeft size={18} /></button>
        <ChatAvatar chat={chat} size="h-10 w-10" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold text-slate-900">{title(chat)}</div>
          <div className="font-mono text-[12px] text-slate-500">{phoneText(chat.phone)}</div>
        </div>
        {record(r)}
        {canAdd && canBecomeLead(chat) && <Button type="button" className="h-9! px-3!" onClick={() => onAdd(chat)}>Add to Lead</Button>}
      </header>
      <dl className="flex flex-wrap gap-x-6 gap-y-1 border-b border-slate-200 bg-white px-4 py-2 text-xs">
        {details.map(([label, value]) => (
          <div key={label} className="flex gap-1.5"><dt className="text-slate-400">{label}</dt><dd className="text-slate-700">{value}</dd></div>
        ))}
      </dl>
      <div className="flex min-h-0 flex-1 flex-col-reverse gap-2 overflow-y-auto px-3 py-4 sm:px-6">
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            <div className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm text-slate-800 sm:max-w-[70%] ${m.mine ? "rounded-br-md bg-brand-50" : "rounded-bl-md border border-slate-200 bg-white"}`}>
                {m.file && (
                  <a href={m.file.url} target="_blank" rel="noreferrer" className="mb-1 flex items-center gap-1.5 font-medium text-brand-dark hover:underline">
                    {m.file.image
                      // eslint-disable-next-line @next/next/no-img-element -- a picture on ChatApp's own server
                      ? <img src={m.file.url} alt={m.file.name} loading="lazy" className="h-48 max-w-full rounded-lg object-cover" />
                      : <><Paperclip size={15} className="shrink-0" /><span className="break-all">{m.file.name}</span></>}
                  </a>
                )}
                {m.text ? <div className="whitespace-pre-wrap break-words">{m.text}</div> : !m.file && <div className="text-slate-500">[{m.type || "message"}]</div>}
                {m.at && <div className="mt-1 text-right text-[11px] text-slate-500">{timeOf(m.at)}</div>}
              </div>
            </div>
            {m.at && (i === messages.length - 1 || daysAgo(messages[i + 1].at) !== daysAgo(m.at)) && (
              <div className="my-1 self-center rounded-full border border-slate-200 bg-white px-3 py-0.5 text-[11px] text-slate-500">{dayText(m.at)}</div>
            )}
          </Fragment>
        ))}
        {next && !loading && <button type="button" onClick={() => add(next)} className="self-center text-sm font-medium text-brand-dark hover:underline">Load older messages</button>}
        {loading && <div className="self-center py-2 text-sm text-slate-500">Loading...</div>}
        {error && <div className="self-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {!loading && !error && messages.length === 0 && <div className="m-auto text-sm text-slate-500">No message in this chat.</div>}
      </div>
    </>
  );
}

export default function ChatAppPage() {
  const [rows, setRows] = useState([]);
  const [next, setNext] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(null); // the chat on the right
  const [selecting, setSelecting] = useState(false); // tick boxes in the list
  const [last, setLast] = useState({}); // chat id -> its last message, filled in after the list
  const [canAdd, setCanAdd] = useState(false);
  const [picked, setPicked] = useState([]); // chat ids ticked for "Add to Lead"
  const [adding, setAdding] = useState(null); // the chats in the Add popup
  const [toast, setToast] = useState("");

  useEffect(() => {
    const missing = rows.filter((r) => !last[r.id]).slice(0, 10).map((r) => r.id);
    if (!missing.length) return;
    const controller = new AbortController();
    const none = Object.fromEntries(missing.map((id) => [id, { text: "", type: "" }]));
    load(`last=${encodeURIComponent(missing.join(","))}`, controller.signal)
      .then((j) => setLast((all) => ({ ...all, ...none, ...j.last })))
      .catch((e) => { if (e.name !== "AbortError") setLast((all) => ({ ...all, ...none })); });
    return () => controller.abort();
  }, [rows, last]);

  async function fetchChats(before, signal) {
    setLoading(true);
    setError("");
    try {
      const j = await load(before ? `before=${before}` : "", signal);
      if (!before) { setLast({}); setPicked([]); }
      setCanAdd(Boolean(j.canAdd));
      setRows((list) => (before ? [...list, ...j.rows.filter((r) => !list.some((x) => x.id === r.id))] : j.rows));
      setNext(j.next);
      setLoading(false);
    } catch (e) {
      if (e.name !== "AbortError") { setError(e.message); setLoading(false); }
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- first page of chats
    fetchChats("", controller.signal);
    return () => controller.abort();
  }, []);

  const inTab = (r, key) => key === "all" || (key === "new" ? !r.record : Boolean(r.record));
  const term = q.trim().toLowerCase();
  const digits = term.replace(/\D/g, "");
  const shown = rows.filter((r) => inTab(r, tab) && (!term || `${r.name} ${r.record?.name ?? ""}`.toLowerCase().includes(term) || (digits.length > 2 && r.phone.includes(digits))));
  // A full mobile number that is not among the loaded chats can still be opened directly.
  const direct = digits.length >= 10 && !rows.some((r) => r.phone.endsWith(digits.slice(-10))) ? `91${digits.slice(-10)}` : "";
  const current = open && (rows.find((r) => r.id === open.id) ?? open);

  const addable = canAdd ? shown.filter(canBecomeLead).slice(0, ADD_MAX) : [];
  const chosen = canAdd ? rows.filter((r) => picked.includes(r.id) && canBecomeLead(r)) : [];
  const allPicked = addable.length > 0 && addable.every((r) => picked.includes(r.id));
  const toggle = (id) => setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : list.length < ADD_MAX ? [...list, id] : list));
  const added = (done, all) => {
    const ids = Object.fromEntries(done.map((d) => [d.chatId, d.id]));
    const known = (r) => (ids[r.id] ? { ...r, record: { kind: "lead", id: ids[r.id], name: r.name } } : r);
    setRows((list) => list.map(known));
    setOpen((r) => r && known(r));
    setPicked((list) => list.filter((id) => !ids[id]));
    if (done.length) { setToast(`${done.length} lead${done.length > 1 ? "s" : ""} added`); setTimeout(() => setToast(""), 3000); }
    if (all) setAdding(null);
  };

  const preview = (r) => {
    const m = last[r.id];
    if (!m) return "...";
    if (m.type && m.type !== "text") {
      const Icon = m.type === "image" ? ImageIcon : Paperclip;
      return <span className="inline-flex items-center gap-1 capitalize"><Icon size={13} /> {m.type}</span>;
    }
    return m.text;
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4">
      <h1 className={T.PAGE_TITLE}>ChatApp</h1>
      {error && <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className="flex h-[calc(100dvh-210px)] min-h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white md:h-[calc(100dvh-180px)]">
        <aside className={`${current ? "hidden md:flex" : "flex"} w-full min-w-0 flex-col md:w-[340px] md:shrink-0 md:border-r md:border-slate-200 xl:w-[380px]`}>
          <div className="space-y-2.5 border-b border-slate-200 p-3">
            <div className="flex items-center gap-2">
              <div className={`${T.SEARCH} min-w-0 flex-1`}>
                <Search size={16} />
                <input placeholder="Name or mobile" aria-label="Search chats" value={q} onChange={(e) => setQ(e.target.value)} className={T.SEARCH_INPUT} />
              </div>
              {canAdd && (
                <button type="button" title="Select chats to add" aria-label="Select chats to add" aria-pressed={selecting} onClick={() => { setSelecting(!selecting); setPicked([]); }} className={`rounded-lg border p-2 ${selecting ? "border-brand bg-brand-50 text-brand-dark" : "border-slate-200 text-slate-500 hover:bg-slate-50"}`}><CheckSquare size={17} /></button>
              )}
              <button type="button" title="Refresh" aria-label="Refresh" disabled={loading} onClick={() => fetchChats("")} className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={17} className={loading ? "animate-spin" : ""} /></button>
            </div>
            <div className="flex gap-1.5 overflow-x-auto" role="tablist">
              {TABS.map(([key, label]) => (
                <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${tab === key ? "border-brand bg-brand-50 text-brand-dark" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  {label} <span className="tabular-nums opacity-70">{rows.filter((r) => inTab(r, key)).length}{next ? "+" : ""}</span>
                </button>
              ))}
            </div>
            {selecting && (
              <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
                <label className="flex items-center gap-2">
                  <input type="checkbox" disabled={!addable.length} checked={allPicked} onChange={() => setPicked(allPicked ? [] : addable.map((r) => r.id))} />
                  Select all new numbers
                </label>
                {chosen.length > 0 && <Button type="button" className="h-8! px-3! text-xs!" onClick={() => setAdding(chosen)}>Add {chosen.length} to Lead</Button>}
              </div>
            )}
            {direct && <button type="button" className={T.TOOL_BUTTON} onClick={() => setOpen({ id: `${direct}@c.us`, phone: direct, name: "" })}>Open chat of {phoneText(direct)}</button>}
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {shown.map((r) => (
              <div key={r.id} className={`flex items-center border-b border-slate-100 ${current?.id === r.id ? "bg-brand-50" : "hover:bg-slate-50"}`}>
                {selecting && <span className="flex w-9 shrink-0 justify-end">{canBecomeLead(r) && <input type="checkbox" aria-label={`Select ${title(r)}`} checked={picked.includes(r.id)} onChange={() => toggle(r.id)} />}</span>}
                <button type="button" onClick={() => setOpen(r)} className="flex min-w-0 flex-1 items-center gap-3 px-3 py-2.5 text-left">
                  <ChatAvatar chat={r} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium text-slate-900">{title(r)}</span>
                      {r.lastAt && <span className="shrink-0 text-[11px] text-slate-500">{daysAgo(r.lastAt) === 0 ? timeOf(r.lastAt) : dayText(r.lastAt)}</span>}
                    </span>
                    <span className="mt-0.5 flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] text-slate-500">{preview(r)}</span>
                      {r.unread > 0 && <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-brand-dark px-1.5 text-[11px] font-medium text-white">{r.unread}</span>}
                    </span>
                    <span className={`mt-0.5 block text-[11px] ${r.record ? "font-mono text-slate-500" : "text-amber-700"}`}>{r.record ? r.record.id : "New number"}</span>
                  </span>
                </button>
              </div>
            ))}
            {loading && Array.from({ length: 6 }).map((_, i) => <div key={i} className="flex items-center gap-3 px-3 py-3"><div className="skeleton h-11 w-11 rounded-full" /><div className="skeleton h-4 flex-1" /></div>)}
            {!loading && !error && shown.length === 0 && <div className="px-4 py-12 text-center text-sm text-slate-500">{term || tab !== "all" ? "No matches in the loaded chats" : "No chat yet"}</div>}
            {next && !loading && <button type="button" onClick={() => fetchChats(next)} className="w-full py-3 text-sm font-medium text-brand-dark hover:bg-slate-50">Load older chats</button>}
          </div>
        </aside>
        <section className={`${current ? "flex" : "hidden md:flex"} min-w-0 flex-1 flex-col bg-slate-50 bg-[radial-gradient(var(--color-slate-200)_1px,transparent_1px)] bg-[size:18px_18px]`}>
          {current
            ? <Chat key={current.id} chat={current} canAdd={canAdd} onBack={() => setOpen(null)} onAdd={(c) => setAdding([c])} />
            : (
              <div className="m-auto flex flex-col items-center gap-3 px-6 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-dark"><MessageCircle size={28} /></span>
                <div className="text-base font-medium text-slate-800">Select a chat</div>
                <div className="text-sm text-slate-500">Its messages open here.</div>
              </div>
            )}
        </section>
      </div>
      {adding && <AddLeads chats={adding} onClose={() => setAdding(null)} onAdded={added} />}
      <Toast message={toast} />
    </div>
  );
}
