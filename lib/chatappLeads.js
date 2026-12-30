import { cleanLeadInput, createLead, findOpenLeadByMobile, validateLead } from "@/lib/leads";
import { sqlOpenLeadMobiles } from "@/lib/sql";
import { db, useDb } from "@/lib/pg";
import { lastCustomerText } from "@/lib/chatapp";

// "Add to Lead" on the ChatApp page (owner decision, 2026-12-30): a chosen chat becomes a lead, made like Add lead makes one
// (open, stage new, created by the signed-in user, no assignment, no WhatsApp). WhatsApp gives no Village / State / BP SC Number.
export const WHATSAPP_SOURCE = "WhatsApp";

const text = (v, max) => String(v ?? "").replace(/\u0000/g, "").trim().slice(0, max);

async function hasCase(mobile) {
  if (!useDb) return false;
  const rows = await db()`select 1 from cases where right(regexp_replace(mobile, '\\D', '', 'g'), 10) = ${mobile} limit 1`;
  return rows.length > 0;
}

// -> { id } or { error }
export async function addChatLead({ chatId, name, remark }, user) {
  const mobile = /^91([6-9]\d{9})@c\.us$/.exec(String(chatId ?? ""))?.[1];
  if (!mobile) return { error: "Only Indian mobile numbers can be added" };
  const customerName = text(name, 120);
  if (customerName.length < 2) return { error: "Enter the customer name" };
  const open = useDb ? (await sqlOpenLeadMobiles([mobile])).size > 0 : Boolean(await findOpenLeadByMobile(mobile));
  if (open) return { error: "An open lead with this number already exists" };
  if (await hasCase(mobile)) return { error: "A case with this number already exists" };

  const message = text(remark, 1000) || (await lastCustomerText(chatId).catch(() => ""));
  const input = cleanLeadInput({ customerName, mobile, source: WHATSAPP_SOURCE, remark: message });
  const invalid = validateLead(input);
  if (invalid) return { error: invalid };

  const now = new Date().toISOString();
  const record = {
    timestamp: now,
    updatedAt: now,
    status: "open",
    lostReason: "",
    convertedCaseId: null,
    createdBy: user.name,
    updatedBy: user.name,
    followUps: [],
    ...input,
    agent: user.name,
  };
  await createLead(record);
  return { id: record.id };
}
