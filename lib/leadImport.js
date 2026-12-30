// Lead import (Leads page > Import > Lead import): an Excel / CSV file of NEW leads for the Leads page (Open tab).
// Not to be confused with lib/consumers.js, the BP SC Number suggestion data, which creates no lead.
// Used by the browser (checks every row before sending) and the server (checks each row again before saving).
// The rules are the ones of the Add lead form / `validateLead` (lib/leads.js).

export const LEAD_IMPORT_BATCH = 500; // rows per request to /api/leads/import

export const LEAD_SOURCES = ["Field Visit", "Office", "Incoming Call", "Website", "WhatsApp"];
export const LEAD_STATES = ["Odisha", "Chhattisgarh"];
export const LEAD_TEMPERATURES = ["Interested", "Follow up Required", "Not Interested"];

// One entry per file column. `column` is the header of the template; a file may also use `label` or any `aliases`
// (letter case, spaces and "_" do not matter). `required` columns must be filled in every row.
export const LEAD_IMPORT_COLUMNS = [
  { key: "customerName", column: "customer_name", label: "Customer Name", required: true, aliases: ["name"], help: "Full name of the customer", example: "Ramesh Sahu" },
  { key: "mobile", column: "mobile_number", label: "Mobile Number", required: true, aliases: ["mobile", "mobile no", "phone", "phone number"], help: "10 digits. +91 or a leading 0 is removed. A foreign number as +<country code><number>. An open lead with the same mobile number is skipped", example: "9876543210", text: true },
  { key: "source", column: "lead_source", label: "Lead Source", required: true, aliases: ["source"], allowed: LEAD_SOURCES, help: "Where the lead came from", example: "Office" },
  { key: "village", column: "village", label: "Village", required: true, aliases: ["village town", "town"], help: "Village or town", example: "Bargarh" },
  { key: "state", column: "state", label: "State", required: false, allowed: LEAD_STATES, help: "Decides the BP SC Number length (Odisha 12 digits, Chhattisgarh 10 digits)", example: "Odisha" },
  { key: "email", column: "email", label: "Email", required: false, aliases: ["e-mail", "email id"], help: "One email address", example: "ramesh@example.com" },
  { key: "address", column: "address", label: "Address", required: false, help: "Full address, up to 500 characters", example: "Ward 4, Near school" },
  { key: "bpScNumber", column: "bp_sc_number", label: "BP SC Number", required: false, aliases: ["bp sc", "bp number", "consumer number", "scno"], help: "Digits only. If State is given: 12 digits for Odisha, 10 for Chhattisgarh. It is mandatory later at Document Receive", example: "515201200256", text: true },
  { key: "productInterested", column: "product_type", label: "Product Type", required: false, aliases: ["product interested", "product"], allowed: ["On-grid", "Hybrid"], help: "On-grid or Hybrid", example: "On-grid" },
  { key: "connectionType", column: "connection_type", label: "Connection Type", required: false, allowed: ["Domestic", "Commercial"], help: "Domestic or Commercial", example: "Domestic" },
  { key: "kwWanted", column: "system_size_kw", label: "System Size (kW)", required: false, aliases: ["kw", "kw wanted", "energy need kw"], help: "A number, for example 3 or 3.5", example: "3" },
  { key: "monthlyBill", column: "monthly_bill", label: "Monthly Bill", required: false, aliases: ["average monthly bill"], help: "Average monthly electricity bill in rupees (a number)", example: "2500" },
  { key: "branch", column: "branch", label: "Branch", required: false, help: "Must be a value of Settings > System Masters > Branch (for example PDM, BGH)", example: "PDM" },
  { key: "temperature", column: "lead_temperature", label: "Lead Temperature", required: false, aliases: ["temperature"], allowed: LEAD_TEMPERATURES, help: "Empty means Follow up Required", example: "Follow up Required" },
  { key: "remark", column: "remark", label: "Remark", required: false, aliases: ["remarks", "comment"], help: "Any note, up to 1000 characters", example: "Wants a call in the evening" },
  { key: "leadDate", column: "lead_date", label: "Lead Date", required: false, aliases: ["created", "created date", "date"], help: "When the lead came: 25/12/2026 or 2026-12-25 (a time may follow: 25/12/2026 14:30). Empty means the import time. Not in the future", example: "25/12/2026", text: true },
];

// Header text -> comparable key: "customer_name", "Customer Name" and "CUSTOMER NAME" are the same column.
const headerKey = (text) => String(text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// Column positions in a header row: { customerName: 0, ... } (-1 when absent) and the required columns that are missing.
export function findLeadColumns(headerRow) {
  const keys = headerRow.map(headerKey);
  const index = {};
  for (const c of LEAD_IMPORT_COLUMNS) {
    index[c.key] = -1;
    for (const name of [c.column, c.label, ...(c.aliases ?? [])]) {
      const at = keys.indexOf(headerKey(name));
      if (at >= 0) { index[c.key] = at; break; }
    }
  }
  const missing = LEAD_IMPORT_COLUMNS.filter((c) => c.required && index[c.key] < 0).map((c) => c.column);
  return { index, missing };
}

const text = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
// Excel may give a long number as 515201200256 or 515201200256.0.
const numberText = (v) => text(v).replace(/^(\d+)\.0+$/, "$1");
const pick = (value, list, synonyms = {}) => {
  if (!text(value)) return "";
  const k = headerKey(value);
  if (!k) return null; // text with no letters or digits (e.g. only symbols) is not a choice
  const direct = list.find((item) => headerKey(item) === k);
  return direct ?? synonyms[k] ?? null; // null = a value that is not allowed
};

// 98765 43210 / +91 98765 43210 / 09876543210 -> 9876543210; another country keeps +<digits>. "" = not a mobile number.
export function normalizeMobile(value) {
  const raw = numberText(value);
  if (/e\+?\d/i.test(raw)) return ""; // Excel turned it into 9.88E+09
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  if (digits.length === 10) return digits;
  if (digits.length >= 8 && digits.length <= 14) return `+${digits}`;
  return "";
}

const amount = (value, label) => {
  const raw = text(value).replace(/,/g, "");
  if (!raw) return { value: 0 };
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return { error: `${label} must be a number (0 or more)` };
  return { value: Math.round(n * 100) / 100 };
};

// "25/12/2026", "25-12-2026 14:30", "2026-12-25", "2026-12-25T14:30:00" or an Excel date number -> ISO time (India time). "" = none; null = not a date.
export function parseLeadDate(value) {
  const raw = text(value);
  if (!raw) return "";
  const IST = "+05:30";
  const iso = (y, m, d, hh = 0, mm = 0, ss = 0) => {
    if (m < 1 || m > 12 || d < 1 || d > 31 || hh > 23 || mm > 59 || ss > 59) return null;
    if (new Date(Date.UTC(y, m - 1, d)).getUTCDate() !== d) return null; // 31 Feb and the like
    const date = new Date(`${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}T${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}${IST}`);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  };
  let m;
  if (/^\d{5}(\.\d+)?$/.test(raw) && Number(raw) > 20000 && Number(raw) < 80000) { // Excel serial date
    const ms = Date.UTC(1899, 11, 30) + Math.round(Number(raw) * 86400000);
    const d = new Date(ms);
    return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds());
  }
  if ((m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(raw))) return iso(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0), +(m[6] ?? 0));
  if ((m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?\s*([ap]m)?)?$/i.exec(raw))) {
    let hh = +(m[4] ?? 0);
    if (m[7]) hh = (hh % 12) + (m[7].toLowerCase() === "pm" ? 12 : 0);
    return iso(+m[3], +m[2], +m[1], hh, +(m[5] ?? 0), +(m[6] ?? 0));
  }
  return null;
}

// One file row -> { row } (cleaned lead fields) or { error, fields } (why the row is not imported, and the keys of the columns it is about).
// `branches`: the Branch master values (the server always passes them; the browser too when it could load them).
export function cleanLeadRow(input, { branches = null } = {}) {
  const row = {
    customerName: text(input?.customerName).slice(0, 200),
    mobile: "",
    source: "",
    village: text(input?.village).slice(0, 300),
    state: "",
    email: text(input?.email).slice(0, 160),
    address: text(input?.address).slice(0, 500),
    bpScNumber: numberText(input?.bpScNumber).replace(/\s+/g, ""),
    productInterested: "",
    connectionType: "",
    kwWanted: 0,
    monthlyBill: 0,
    branch: "",
    temperature: "Follow up Required",
    remark: text(input?.remark).slice(0, 1000),
    leadDate: "",
  };
  const mobileGiven = text(input?.mobile);
  row.mobile = normalizeMobile(input?.mobile);
  const sourceChoice = pick(input?.source, LEAD_SOURCES);
  row.source = sourceChoice ?? "";

  const empty = [];
  const emptyKeys = [];
  const need = (missing, label, key) => { if (missing) { empty.push(label); emptyKeys.push(key); } };
  need(!row.customerName, "Customer Name", "customerName");
  need(!mobileGiven, "Mobile Number", "mobile");
  need(!text(input?.source), "Lead Source", "source");
  need(!row.village, "Village", "village");
  if (empty.length) return { error: `${empty.join(", ")} ${empty.length > 1 ? "are" : "is"} required`, fields: emptyKeys };

  if (!row.mobile) return { error: `Mobile Number "${mobileGiven.slice(0, 30)}" is not valid (use 10 digits; format the column as Text)`, fields: ["mobile"] };
  if (sourceChoice === null) return { error: `Lead Source "${text(input?.source).slice(0, 30)}" must be one of: ${LEAD_SOURCES.join(", ")}`, fields: ["source"] };

  const state = pick(input?.state, LEAD_STATES);
  if (state === null) return { error: `State "${text(input?.state).slice(0, 30)}" must be Odisha or Chhattisgarh`, fields: ["state"] };
  row.state = state;
  if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) return { error: `Email "${row.email.slice(0, 40)}" is not valid`, fields: ["email"] };
  if (row.bpScNumber) {
    if (!/^\d+$/.test(row.bpScNumber)) return { error: "BP SC Number must have digits only", fields: ["bpScNumber"] };
    const length = { Odisha: 12, Chhattisgarh: 10 }[row.state];
    if (length && row.bpScNumber.length !== length) return { error: `BP SC Number must be ${length} digits for ${row.state}`, fields: ["bpScNumber", "state"] };
    if (row.bpScNumber.length > 20) return { error: "BP SC Number is too long", fields: ["bpScNumber"] };
  }
  const product = pick(input?.productInterested, ["On-grid", "Hybrid"], { ONGRID: "On-grid" });
  if (product === null) return { error: `Product Type "${text(input?.productInterested).slice(0, 30)}" must be On-grid or Hybrid`, fields: ["productInterested"] };
  row.productInterested = product;
  const connection = pick(input?.connectionType, ["Domestic", "Commercial"], { RESIDENTIAL: "Domestic" });
  if (connection === null) return { error: `Connection Type "${text(input?.connectionType).slice(0, 30)}" must be Domestic or Commercial`, fields: ["connectionType"] };
  row.connectionType = connection;
  const kw = amount(input?.kwWanted, "System Size (kW)");
  if (kw.error) return { error: kw.error, fields: ["kwWanted"] };
  row.kwWanted = kw.value;
  const bill = amount(input?.monthlyBill, "Monthly Bill");
  if (bill.error) return { error: bill.error, fields: ["monthlyBill"] };
  row.monthlyBill = bill.value;
  const temperature = pick(input?.temperature, LEAD_TEMPERATURES);
  if (temperature === null) return { error: `Lead Temperature "${text(input?.temperature).slice(0, 30)}" must be ${LEAD_TEMPERATURES.join(", ")}`, fields: ["temperature"] };
  if (temperature) row.temperature = temperature;

  const branch = text(input?.branch);
  if (branch) {
    if (branches) {
      const found = branches.find((b) => headerKey(b) === headerKey(branch));
      if (!found) return { error: `Branch "${branch.slice(0, 30)}" is not in Settings > System Masters > Branch`, fields: ["branch"] };
      row.branch = found;
    } else row.branch = branch;
  }
  const date = parseLeadDate(input?.leadDate);
  if (date === null) return { error: `Lead Date "${text(input?.leadDate).slice(0, 30)}" is not a date (use 25/12/2026 or 2026-12-25)`, fields: ["leadDate"] };
  if (date && new Date(date).getTime() > Date.now() + 86400000) return { error: "Lead Date cannot be in the future", fields: ["leadDate"] };
  row.leadDate = date;
  return { row };
}
