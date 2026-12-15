// Groups a case's files (row.documents of lib/caseDocumentsQuery.js: [{ label, name, url }]) by the page they were uploaded on,
// in pipeline order. Used by the Customer Documents page. A label such as "Aadhaar Card (Front Side)" or "Meter Images (2)" is
// matched by its base name; anything unknown goes to "Other". Pure (no database), safe to import in the browser.
const GROUPS = [
  ["Document Receive", ["Aadhaar Card", "PAN Card", "Bank Passbook", "Electricity Bill", "Terrace Geotag Photo", "Ownership Doc / Salary Slip"]],
  ["Corrections", ["Corrected Document / Bill", "Owner Change Document"]],
  ["Survey List", ["Survey Photos"]],
  ["Make Agreement", ["Signed Agreement"]],
  ["JanSamarth", ["JanSamarth Digital Approval"]],
  ["Bank File Submission", ["Bank Submission File"]],
  ["Director Approval", ["Director Approval"]],
  ["Accounts Cash Receipt", ["Signed Receipt", "Invoice"]],
  ["Bill & DCR", ["DCR", "Work Completion"]],
  ["Installation Pending", ["Plant Geotag", "Panel Serial No.", "Inverter Serial No."]],
  ["Installation Submission", ["Portal Submission"]],
  ["Inspection", ["Inspection File"]],
  ["Meter Installation", ["Meter Geotag", "Meter Images"]],
  ["Final Bank File", ["Final Bank File"]],
];

export const baseLabel = (label) => String(label ?? "").replace(/ \((Front Side|Back Side|\d+)\)$/, "");

// -> [{ group, files: [{ label, name, url }] }], groups with no file left out.
export function groupDocuments(documents) {
  const byGroup = new Map();
  for (const file of documents ?? []) {
    const base = baseLabel(file.label);
    const group = GROUPS.find(([, labels]) => labels.includes(base))?.[0] ?? "Other";
    if (!byGroup.has(group)) byGroup.set(group, []);
    byGroup.get(group).push(file);
  }
  const order = [...GROUPS.map(([name]) => name), "Other"];
  return order.filter((name) => byGroup.has(name)).map((group) => ({ group, files: byGroup.get(group) }));
}
