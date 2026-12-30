"use client";

import { Fragment } from "react";
import { Paperclip } from "lucide-react";
import { Pill } from "@/components/ui";

// WhatsApp-like message list: oldest on top, day separators, ours on the right. `messages` come newest first;
// flex-col-reverse starts at the bottom and keeps the place when older ones are added. `children` sit above the oldest.
export const timeOf = (value) => new Date(value).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
export const daysAgo = (value) => Math.round((new Date().setHours(0, 0, 0, 0) - new Date(value).setHours(0, 0, 0, 0)) / 86400000);
export function dayText(value) {
  const ago = daysAgo(value);
  if (ago === 0) return "Today";
  if (ago === 1) return "Yesterday";
  return new Date(value).toLocaleDateString("en-IN", ago < 7 ? { weekday: "long" } : { day: "2-digit", month: "short", year: "2-digit" });
}

// A message of ours that the system sent with a template (only its values are kept, not the full text).
const STATUS = { sent: ["green", "Sent"], failed: ["red", "Failed"], skipped: ["amber", "Not sent"], dry_run: ["gray", "Test, not sent"], manual: ["blue", "Opened by hand"] };

function Bubble({ m }) {
  const s = m.system;
  return (
    <div className={`flex ${m.mine ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-sm text-slate-800 sm:max-w-[70%] ${m.mine ? "rounded-br-md bg-brand-50" : "rounded-bl-md border border-slate-200 bg-white"}`}>
        {s && (
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="font-semibold">{s.title}</span>
            <Pill color={STATUS[s.status]?.[0] ?? "gray"}>{STATUS[s.status]?.[1] ?? s.status}</Pill>
          </div>
        )}
        {m.file && (
          <a href={m.file.url} target="_blank" rel="noreferrer" className="mb-1 flex items-center gap-1.5 font-medium text-brand-dark hover:underline">
            {m.file.image
              // eslint-disable-next-line @next/next/no-img-element -- a picture on ChatApp's own server
              ? <img src={m.file.url} alt={m.file.name} loading="lazy" className="h-48 max-w-full rounded-lg object-cover" />
              : <><Paperclip size={15} className="shrink-0" /><span className="break-all">{m.file.name}</span></>}
          </a>
        )}
        {m.text ? <div className="whitespace-pre-wrap break-words">{m.text}</div> : !m.file && !s && <div className="text-slate-500">[{m.type || "message"}]</div>}
        {s?.values.length > 0 && <div className="break-words text-xs text-slate-600">{s.values.join(" · ")}</div>}
        {s?.reason && s.status !== "sent" && <div className="mt-0.5 break-words text-xs text-rose-600">{s.reason}</div>}
        <div className="mt-1 text-right text-[11px] text-slate-500">
          {[s && (s.to !== "Customer" ? `To ${s.to}` : "System message"), s?.by, m.at && timeOf(m.at)].filter(Boolean).join(" · ")}
        </div>
      </div>
    </div>
  );
}

export default function ChatThread({ messages, className = "", children }) {
  return (
    <div className={`flex min-h-0 flex-col-reverse gap-2 overflow-y-auto px-3 py-4 sm:px-6 ${className}`}>
      {messages.map((m, i) => (
        <Fragment key={m.id}>
          <Bubble m={m} />
          {m.at && (i === messages.length - 1 || daysAgo(messages[i + 1].at) !== daysAgo(m.at)) && (
            <div className="my-1 self-center rounded-full border border-slate-200 bg-white px-3 py-0.5 text-[11px] text-slate-500">{dayText(m.at)}</div>
          )}
        </Fragment>
      ))}
      {children}
    </div>
  );
}

// The dotted background of a chat.
export const CHAT_BG = "bg-slate-50 bg-[radial-gradient(var(--color-slate-200)_1px,transparent_1px)] bg-[size:18px_18px]";
