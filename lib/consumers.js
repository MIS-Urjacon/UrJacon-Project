// DISCOM consumer data imported from Excel (Leads page > Import), e.g. "BWED JULY Data.xlsx".
// Used by the browser (reading the file) and the server (checking each row again before saving).

// File column -> table column. All four are required in every row. A file may use the DISCOM header (SCNO, ...) or
// the table's own column name (bp_sc_number, ...; the Export template uses these).
export const CONSUMER_COLUMNS = [
  { key: "bpScNumber", header: "SCNO", column: "bp_sc_number", label: "SCNO (BP SC Number)", required: true },
  { key: "customerName", header: "NAME", column: "customer_name", label: "NAME", required: true },
  { key: "mobileNumber", header: "MOBILE_NO", column: "mobile_number", label: "MOBILE_NO", required: true },
  { key: "village", header: "ADDRESS_1", column: "village", label: "ADDRESS_1 (village)", required: true },
];

// Header text -> comparable key: "ADDRESS_1", "Address 1" and "address1" are the same column.
export const headerKey = (text) => String(text ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");

// Column positions in a header row: { bpScNumber: 2, ... } and the required columns that are missing.
export function findColumns(headerRow) {
  const keys = headerRow.map(headerKey);
  const index = {};
  for (const c of CONSUMER_COLUMNS) {
    index[c.key] = keys.indexOf(headerKey(c.header));
    if (index[c.key] < 0) index[c.key] = keys.indexOf(headerKey(c.column));
  }
  const missing = CONSUMER_COLUMNS.filter((c) => c.required && index[c.key] < 0).map((c) => `${c.header} / ${c.column}`);
  return { index, missing };
}

const text = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
// Excel may give a long number as 515201200256 or 515201200256.0.
const numberText = (v) => text(v).replace(/^(\d+)\.0+$/, "$1");

// One row -> { row } or { error }. Text is trimmed and inner spaces collapsed.
export function cleanConsumer(input) {
  const row = {
    bpScNumber: numberText(input?.bpScNumber).slice(0, 40),
    customerName: text(input?.customerName).slice(0, 200),
    village: text(input?.village).slice(0, 300),
    mobileNumber: numberText(input?.mobileNumber).slice(0, 40),
  };
  const missing = CONSUMER_COLUMNS.filter((c) => c.required && !row[c.key]).map((c) => c.header);
  if (missing.length) return { error: `${missing.join(", ")} empty` };
  return { row };
}

export const IMPORT_BATCH = 2000; // rows per request to /api/consumers/import
