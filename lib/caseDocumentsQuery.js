import { db } from "@/lib/pg";

// The Documents column of every case table: all the files a case has, read straight from the page tables' file columns
// (one read-only query for the cases of the page being shown). Nothing here is saved back to a case.
// [table, column, label, order]: the column holds [{ url, name, type? }].
const SOURCES = [
  ["document_receive", "aadhaar_files", "Aadhaar Card", 10],
  ["document_receive", "pan_files", "PAN Card", 20],
  ["document_receive", "passbook_files", "Bank Passbook", 30],
  ["document_receive", "bill_files", "Electricity Bill", 40],
  ["document_receive", "terrace_photo_files", "Terrace Geotag Photo", 50],
  ["document_receive", "ownership_files", "Ownership Doc / Salary Slip", 60],
  ["make_agreement", "agreement_files", "Signed Agreement", 70],
  ["jansamarth", "bank_file_files", "JanSamarth Digital Approval", 80],
  ["jansamarth", "quotation_files", "JanSamarth Quotation Image", 85],
  ["file_submission", "submission_files", "Bank Submission File", 90],
  ["check_for_approval", "approval_files", "Director Approval", 100],
  ["accounts_cash_receipt", "receipt_files", "Signed Receipt", 110],
  ["warranty_handover", "extra->'warrantyFiles'", "Warranty Documents", 405],
  ["handover", "receipt_files", "Handover Receipt", 400],
  ["handover", "warranty_files", "Warranty Documents", 410],
  ["handover", "consumer_agreement_files", "Consumer Agreement", 420],
  ["accounts_cash_receipt", "invoice_files", "Invoice", 120],
  ["bill_dcr", "invoice_files", "Invoice", 121],
  ["bill_dcr", "dcr_files", "DCR", 130],
  ["bill_dcr", "work_completion_files", "Work Completion", 140],
  ["portal_submission", "portal_files", "Portal Submission", 150],
  ["inspection_filing", "inspection_files", "Inspection File", 160],
  ["installation_pending", "plant_geotag_files", "Plant Geotag", 170],
  ["installation_pending", "panel_serial_files", "Panel Serial No.", 180],
  ["installation_pending", "inverter_serial_files", "Inverter Serial No.", 190],
  ["meter_installation", "meter_geotag_files", "Meter Geotag", 200],
  ["meter_installation", "meter_images", "Meter Images", 210],
  ["final_30_percent_file", "final_bank_files", "Final Bank File", 220],
  ["name_correction", "correction_files", "Corrected Document / Bill", 230],
  ["owner_change", "owner_files", "Owner Change Document", 240],
  ["survey_list", "photo_files", "Survey Photos", 250],
];

// One statement for every source: the latest visit of each case that has files in that column.
const TEXT = SOURCES.map(([table, column, label, order]) =>
  `select case_id, ${order} ord, '${label}' label, attempt, ${column} files from ${table}
   where case_id = any($1::text[]) and jsonb_typeof(${column}) = 'array' and jsonb_array_length(${column}) > 0`).join("\nunion all\n")
  // Files that do not sit in a page table: the files attached to the case's Issues & Problems rows and the PDFs of the
  // quotations sent to the customer (through the case's lead).
  + `
union all
select i.case_id, 300 ord, 'Issue Attachment' label, 0 attempt, jsonb_agg(f) files
  from issue_tracker i, jsonb_array_elements(i.files) f
  where i.case_id = any($1::text[]) and jsonb_typeof(i.files) = 'array' and f ? 'url'
  group by i.case_id
union all
select c.id case_id, 310 ord, 'Quotation PDF' label, 0 attempt,
       jsonb_agg(jsonb_build_object('url', q.pdf_url, 'name', 'Quotation PDF') order by q.sent_at) files
  from cases c join quotation_sent q on q.lead_id = c.lead_id
  where c.id = any($1::text[]) and q.pdf_url is not null and q.pdf_url <> ''
  group by c.id`;

const sideOf = (label, index, total) => {
  if (label === "Aadhaar Card" && total > 1 && index < 2) return `${label} (${index === 0 ? "Front Side" : "Back Side"})`;
  return total > 1 ? `${label} (${index + 1})` : label;
};

// Adds `documents: [{ label, name, url }]` to every row. A failure never breaks the table: the rows come back as they were.
export async function attachDocuments(rows) {
  const ids = rows.map((row) => row?.id).filter(Boolean);
  if (!ids.length) return rows;
  let found;
  try {
    found = await db().unsafe(TEXT, [ids]);
  } catch (error) {
    console.error("documents column:", error?.message);
    return rows;
  }
  // keep the latest visit of every (case, source)
  const latest = new Map();
  for (const r of found) {
    const key = `${r.case_id}|${r.ord}`;
    const have = latest.get(key);
    if (!have || r.attempt > have.attempt) latest.set(key, r);
  }
  const byCase = new Map();
  for (const r of [...latest.values()].sort((a, b) => a.ord - b.ord)) {
    const list = byCase.get(r.case_id) ?? [];
    const valid = (r.files ?? []).filter((file) => file?.url);
    valid.forEach((file, index) => {
      if (list.some((x) => x.url === file.url)) return; // the same file listed on two pages (Invoice) is shown once
      const label = sideOf(r.label, index, valid.length);
      list.push({ label, name: file.name || label, url: file.url });
    });
    byCase.set(r.case_id, list);
  }
  return rows.map((row) => ({ ...row, documents: byCase.get(row.id) ?? [] }));
}
