import { randomUUID } from "crypto";
import { db, useDb } from "@/lib/pg";
import { saveUpload } from "@/lib/db";

// ChatApp (chatapp.online), server side only. Read-only: chats and messages are asked from ChatApp when the page is opened.
// Nothing is sent to anyone. A chat becomes a lead only when a person adds it (lib/chatappLeads.js).
const API = "https://api.chatapp.online/v1";
export const CHAT_PAGE = 50;

export class ChatAppError extends Error {}

export const chatAppReady = () =>
  Boolean(process.env.CHATAPP_EMAIL && process.env.CHATAPP_PASSWORD && process.env.CHATAPP_APP_ID && process.env.CHATAPP_LICENSE_ID);

// The access token lives 24 hours: one login per server process, renewed a little before it ends.
async function token(fresh) {
  const kept = globalThis.__chatAppToken;
  if (!fresh && kept && kept.until > Date.now()) return kept.value;
  const res = await fetch(`${API}/tokens`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Lang: "en" },
    body: JSON.stringify({ email: process.env.CHATAPP_EMAIL, password: process.env.CHATAPP_PASSWORD, appId: process.env.CHATAPP_APP_ID }),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const { data } = await res.json().catch(() => ({}));
  if (!data?.accessToken) throw new ChatAppError("ChatApp sign in failed. Check the CHATAPP_ keys.");
  const ends = Number(data.accessTokenEndTime) * 1000 || Date.now() + 3600000;
  globalThis.__chatAppToken = { value: data.accessToken, until: ends - 600000 };
  return data.accessToken;
}

async function get(path, retry = true) {
  const type = process.env.CHATAPP_MESSENGER_TYPE || "grWhatsApp";
  const res = await fetch(`${API}/licenses/${encodeURIComponent(process.env.CHATAPP_LICENSE_ID)}/messengers/${type}${path}`, {
    headers: { Authorization: await token(!retry), Lang: "en" },
    cache: "no-store",
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 401 && retry) return get(path, false);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new ChatAppError(json.error?.message || `ChatApp did not answer (error ${res.status})`);
  return json.data ?? {};
}

const last10 = (v) => String(v ?? "").replace(/\D/g, "").slice(-10);
const iso = (sec) => (Number(sec) > 0 ? new Date(Number(sec) * 1000).toISOString() : null);

// Which of these numbers is already a case or a lead (last 10 digits). One query for each, only for the numbers on screen.
async function records(numbers) {
  const found = new Map();
  if (!useDb || !numbers.length) return found;
  const sql = db();
  const [cases, leads] = await Promise.all([
    sql`select id, customer_name, village, state, bp_sc_number, right(regexp_replace(mobile, '\\D', '', 'g'), 10) phone from cases
      where right(regexp_replace(mobile, '\\D', '', 'g'), 10) = any(${numbers}) order by id`,
    sql`select id, customer_name, status, village, state, bp_sc_number, right(regexp_replace(mobile, '\\D', '', 'g'), 10) phone from leads
      where right(regexp_replace(mobile, '\\D', '', 'g'), 10) = any(${numbers}) order by id`,
  ]);
  const details = (r) => ({ id: r.id, name: r.customer_name, village: r.village ?? "", state: r.state ?? "", bpScNumber: r.bp_sc_number ?? "" });
  for (const l of leads) found.set(l.phone, { kind: l.status === "open" ? "lead" : "oldLead", ...details(l) });
  for (const c of cases) found.set(c.phone, { kind: "case", ...details(c) });
  return found;
}

const chatRow = (c) => ({
  id: c.id,
  name: c.name && last10(c.name) !== last10(c.phone) ? c.name : "",
  phone: String(c.phone ?? ""),
  image: String(c.image ?? "").startsWith("https://") ? c.image : "",
  lastAt: iso(c.lastTime),
  lastInAt: iso(c.timeLastInMessage),
  unread: Number(c.unreadMessages) || 0,
});

const withRecords = async (chats) => {
  const found = new Map();
  const numbers = [...new Set(chats.map((c) => last10(c.phone)).filter((n) => n.length === 10))];
  for (let i = 0; i < numbers.length; i += 500) for (const [k, v] of await records(numbers.slice(i, i + 500))) found.set(k, v);
  return chats.map((c) => ({ ...c, record: found.get(last10(c.phone)) ?? null }));
};

// Every private chat with a message since `from` (ms), for the Dashboard: up to 10 pages of 100, kept 3 minutes.
export async function chatsSince(from) {
  const kept = globalThis.__chatAppSince?.get(from);
  if (kept && kept.until > Date.now()) return kept.value;
  const items = [];
  let before = "";
  let partial = true;
  for (let page = 0; page < 10; page += 1) {
    const batch = (await get(`/chats?limit=100${before ? `&lastTime=${before}` : ""}`)).items ?? [];
    items.push(...batch);
    before = batch.at(-1)?.lastTime;
    if (batch.length < 100 || !before || before * 1000 < from) { partial = false; break; }
  }
  const unique = [...new Map(items.filter((c) => c.type === "private" && c.lastTime * 1000 >= from).map((c) => [c.id, c])).values()];
  const value = { chats: await withRecords(unique.map(chatRow)), partial };
  (globalThis.__chatAppSince ??= new Map()).set(from, { value, until: Date.now() + 180000 });
  return value;
}

// Chats, newest first. before = the lastTime of the oldest chat already shown. Groups are left out.
export async function listChats(before) {
  const data = await get(`/chats?limit=${CHAT_PAGE}${before ? `&lastTime=${before}` : ""}`);
  const items = data.items ?? [];
  return {
    rows: await withRecords(items.filter((c) => c.type === "private").map(chatRow)),
    next: items.length === CHAT_PAGE ? Number(items[items.length - 1].lastTime) || null : null,
  };
}

// The last message of a few chats (ChatApp gives it only chat by chat), five at a time.
export async function lastMessages(chatIds) {
  const out = {};
  for (let i = 0; i < chatIds.length; i += 5) {
    await Promise.all(chatIds.slice(i, i + 5).map(async (id) => {
      const m = (await get(`/chats/${id}`).catch(() => ({}))).lastMessage;
      out[id] = { text: String(m?.previewText ?? "").slice(0, 300), type: m?.type ?? "" };
    }));
  }
  return out;
}

// One chat's messages, newest first. next = ChatApp's own cursor for the older ones.
export async function listMessages(chatId, nextPage) {
  const data = await get(`/chats/${chatId}/messages?limit=30${nextPage ? `&nextPage=${encodeURIComponent(nextPage)}` : ""}`);
  const items = data.items ?? [];
  return {
    messages: items.map((m) => ({
      id: m.id,
      mine: m.side === "out" || m.fromMe === true,
      at: iso(m.time),
      type: m.type ?? "",
      text: m.message?.text || m.message?.caption || "",
      file: m.message?.file?.link ? { url: m.message.file.link, name: m.message.file.name ?? "File", image: String(m.message.file.contentType ?? "").startsWith("image") } : null,
    })),
    next: items.length === 30 ? data.nextPage ?? null : null,
  };
}

// The latest text the customer wrote in a chat (their side only), for the Remark of a lead made from it.
export async function lastCustomerText(chatId) {
  const { messages } = await listMessages(chatId);
  return messages.find((m) => !m.mine && m.text)?.text ?? "";
}

// The photos and PDFs a customer sent (newest first), for Document Receive. Looks at the latest 90 messages of the number's chat.
const FILE_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif", "application/pdf": "pdf" };
const FILE_MAX = 5 * 1024 * 1024;

export async function customerFiles(mobile) {
  const phone = last10(mobile);
  if (phone.length !== 10) return [];
  const files = [];
  let next = "";
  for (let page = 0; page < 3; page += 1) {
    const data = await get(`/chats/91${phone}@c.us/messages?limit=30${next ? `&nextPage=${encodeURIComponent(next)}` : ""}`);
    const items = data.items ?? [];
    for (const m of items) {
      const f = m.message?.file;
      const type = String(f?.contentType ?? "").split(";")[0].toLowerCase();
      if (m.side !== "in" || m.fromMe || !f?.link || !FILE_TYPES[type]) continue;
      files.push({ id: String(m.id), url: f.link, type, name: f.name || `WhatsApp.${FILE_TYPES[type]}`, at: iso(m.time), caption: String(m.message?.caption ?? "").slice(0, 200) });
    }
    next = items.length === 30 ? data.nextPage ?? "" : "";
    if (!next) break;
  }
  return files;
}

// Copies one of those files into our own storage. The address is taken from ChatApp by the message id, never from the browser.
export async function copyCustomerFile(mobile, messageId) {
  const file = (await customerFiles(mobile)).find((f) => f.id === messageId);
  if (!file) throw new ChatAppError("This file is not in the customer's chat any more");
  const res = await fetch(file.url, { cache: "no-store", signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new ChatAppError("Could not download the file from ChatApp");
  if (Number(res.headers.get("content-length")) > FILE_MAX) throw new ChatAppError("This file is larger than 5 MB. Download it and upload it in the document row.");
  const buffer = Buffer.from(await res.arrayBuffer());
  if (buffer.length > FILE_MAX) throw new ChatAppError("This file is larger than 5 MB. Download it and upload it in the document row.");
  const name = `Documents/${randomUUID()}.${FILE_TYPES[file.type]}`;
  await saveUpload(name, buffer, file.type);
  return { url: `/api/files/${name}`, name: file.name, type: file.type };
}
