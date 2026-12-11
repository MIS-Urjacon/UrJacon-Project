import { db, useDb } from "@/lib/pg";
import { readLeads } from "@/lib/leads";

// Quotation reference numbers are made by the system, in the owner's format URJ/Q/26-27/0107: the financial year
// (April to March, India time) and a running number that restarts at 0001 every year. Revisions (R1, R2) and every
// version of a quotation keep their reference; only a new quotation takes the next number.
export const REF_PREFIX = "URJ/Q";

export function financialYear(date = new Date()) {
  const [year, month] = new Date(date).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).split("-").map(Number);
  const start = month >= 4 ? year : year - 1;
  return `${String(start).slice(-2)}-${String(start + 1).slice(-2)}`;
}

// The next reference. With the database it is reserved atomically (function next_quotation_ref: one counter row per financial
// year), so two users opening a new quotation at the same time get different numbers. A form that is opened and then
// abandoned leaves a gap in the numbering; a number is never given twice.
export async function nextQuotationRef(date = new Date()) {
  const prefix = `${REF_PREFIX}/${financialYear(date)}/`;
  if (useDb) {
    const [{ ref }] = await db()`select public.next_quotation_ref(${financialYear(date)}) ref`;
    return ref;
  }
  const used = (await readLeads()).map((lead) => lead.quotationReference ?? "").filter((r) => r.startsWith(prefix));
  const top = used.reduce((max, ref) => Math.max(max, Number(ref.slice(prefix.length).split(/[^0-9]/)[0]) || 0), 0);
  return `${prefix}${String(top + 1).padStart(4, "0")}`;
}
