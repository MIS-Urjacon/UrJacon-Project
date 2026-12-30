"use client";
import { useEffect, useState } from "react";
import ChatThread, { CHAT_BG } from "@/components/ChatThread";

// WhatsApp tab of the customer popup, as one chat: the chat of the customer's mobile on the ChatApp number
// (GET /api/chatapp/customer, both sides) together with what the system sent (GET /api/whatsapp-messages).
// Read-only; asked only when the tab is opened.
async function getJson(url, signal) {
  const res = await fetch(url, { cache: "no-store", signal });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error || `Could not load the messages (error ${res.status})`);
  return json;
}

export default function WhatsAppLog({ caseId = "", leadId = "" }) {
  const who = caseId ? `case=${encodeURIComponent(caseId)}` : `lead=${encodeURIComponent(leadId)}`;
  const [log, setLog] = useState(null); // the system's own messages
  const [chat, setChat] = useState(null); // { messages, next, off }
  const [errors, setErrors] = useState([]);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const fail = (e) => { if (e.name !== "AbortError") setErrors((list) => [...new Set([...list, e.message])]); };
    getJson(`/api/whatsapp-messages?${who}`, controller.signal).then(setLog).catch((e) => { fail(e); setLog({ messages: [] }); });
    getJson(`/api/chatapp/customer?${who}`, controller.signal).then(setChat).catch((e) => { fail(e); setChat({ messages: [], next: null }); });
    return () => controller.abort();
  }, [who]);

  async function older() {
    setMore(true);
    try {
      const j = await getJson(`/api/chatapp/customer?${who}&next=${encodeURIComponent(chat.next)}`);
      setChat((c) => ({ ...j, messages: [...c.messages, ...j.messages.filter((m) => !c.messages.some((x) => x.id === m.id))] }));
    } catch (e) {
      setErrors([e.message]);
    }
    setMore(false);
  }

  if (!log || !chat) return <div className="py-12 text-center text-sm text-slate-400">Loading...</div>;

  // A system message older than the loaded part of the chat waits until the older messages are loaded.
  const from = chat.next ? chat.messages.at(-1)?.at ?? "" : "";
  const system = log.messages.filter((m) => !from || m.at >= from).map((m, i) => ({
    id: `s${i}-${m.at}`, mine: true, at: m.at, system: { title: m.title, status: m.status, reason: m.reason, values: m.values, to: m.to, by: m.by },
  }));
  const messages = [...chat.messages, ...system].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const replies = chat.messages.filter((m) => !m.mine).length;

  return (
    <div className="space-y-2">
      {errors.map((e) => <div key={e} className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{e}</div>)}
      {log.note && <p className="text-sm text-slate-500">{log.note}</p>}
      <p className="text-xs text-slate-500">
        {chat.off ? "ChatApp is not set up, so the customer's replies are not shown." : `${replies ? `${replies} message${replies > 1 ? "s" : ""} from the customer on the ChatApp number.` : "No reply from the customer on the ChatApp number."} Replies to the system number are not captured.`}
      </p>
      <div className={`overflow-hidden rounded-xl border border-slate-200 ${CHAT_BG}`}>
        <ChatThread messages={messages} className="h-[55vh]">
          {chat.next && <button type="button" disabled={more} onClick={older} className="self-center text-sm font-medium text-brand-dark hover:underline">{more ? "Loading..." : "Load older messages"}</button>}
          {!messages.length && <div className="m-auto text-sm text-slate-500">No WhatsApp message yet.</div>}
        </ChatThread>
      </div>
    </div>
  );
}
