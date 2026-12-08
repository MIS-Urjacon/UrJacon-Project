import { MASTER_TYPES } from "@/lib/masterTypes";

// Settings > System Masters > Import: ONE template whose columns are the masters (and the Office code + address). Any
// column can be filled, any can be left out. Shared by the popup (reads the file) and POST /api/masters/import.
export const OFFICE_COLUMNS = [
  { key: "officeCode", label: "Office Code" },
  { key: "officeAddress", label: "Office Address" },
];
export const IMPORT_COLUMNS = [...MASTER_TYPES.map((t) => ({ key: t.key, label: t.label })), ...OFFICE_COLUMNS];
export const MASTERS_IMPORT_MAX = 5000; // values per file

const norm = (text) => String(text ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
// Header text -> column key. The label ("Product Code") and the key ("productCode") both work.
const HEADS = Object.fromEntries(IMPORT_COLUMNS.flatMap((c) => [[norm(c.label), c.key], [norm(c.key), c.key]]));

// First row of the file -> { index: { key: columnIndex }, ignored: [header text of unknown columns] }
export function findImportColumns(header = []) {
  const index = {};
  const ignored = [];
  header.forEach((cell, i) => {
    const key = HEADS[norm(cell)];
    if (key && index[key] === undefined) index[key] = i;
    else if (String(cell ?? "").trim()) ignored.push(String(cell).trim());
  });
  return { index, ignored };
}

// Rows (after the header) -> { masters: { key: [values] }, offices: [{ code, address }] } (blank cells skipped).
export function collectImport(rows, index) {
  const masters = {};
  for (const t of MASTER_TYPES) {
    if (index[t.key] === undefined) continue;
    masters[t.key] = rows.map((r) => String(r[index[t.key]] ?? "").trim()).filter(Boolean);
  }
  const offices = [];
  if (index.officeCode !== undefined) {
    for (const r of rows) {
      const code = String(r[index.officeCode] ?? "").trim();
      const address = index.officeAddress !== undefined ? String(r[index.officeAddress] ?? "").trim() : "";
      if (code || address) offices.push({ code, address });
    }
  }
  return { masters, offices };
}
