// Reads the Login MIS file (CSV or Excel .xlsx) in the browser and gives the template to download.
// No library: CSV is parsed here, and .xlsx (a zip of XML files) is opened with the browser's own
// DecompressionStream. Old .xls files are not supported (save them as .xlsx or .csv).

// The portal's MIS export. "Consumer Number" is the BP SC Number.
// The headers are the database column names (login_mis); the old portal headers (Consumer Number, Consumer Name,
// Mobile No., Proposed Capacity (kWp)) are still read.
export const MIS_COLUMNS = [
  "discom_name", "sub_division_name", "bp_sc_number", "customer_name", "mobile_number", "proposed_capacity", "status",
  "portal_approval_date", "subsidy_redeem_date", "subsidy_reference", "central_disbursal_date", "state_disbursal_date",
];

// Header + one example row (its Consumer Number matches no case, so it can stay or be deleted).
export const MIS_TEMPLATE_ROWS = [
  MIS_COLUMNS,
  ["Example Discom", "Example Sub Division", "1000000000", "Example row: delete it and add your own", "9000000000", "3", "Subsidy Request (Redeemed)", "2026-12-01", "2026-12-05", "SUB-EXAMPLE-001", "", ""],
];

export function downloadMisTemplate() {
  const csv = MIS_TEMPLATE_ROWS.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  // The byte-order mark makes Excel open it as UTF-8.
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "portal-mis-template.csv";
  link.click();
  URL.revokeObjectURL(url);
}

// ---- CSV ----
export function parseCsv(text) {
  const source = text.replace(/^﻿/, "");
  const first = source.split(/\r?\n/, 1)[0] ?? "";
  const delimiter = [",", ";", "\t"].map((d) => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (quoted) {
      if (ch === '"' && source[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && source[i + 1] === "\n") i++;
      row.push(cell); cell = "";
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== "" || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

// ---- XLSX ----
async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function unzip(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let end = -1;
  for (let i = bytes.length - 22; i >= 0; i--) if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("not a zip");
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const files = {};
  for (let n = 0; n < count; n++) {
    if (view.getUint32(p, true) !== 0x02014b50) break;
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    const data = bytes.subarray(start, start + size);
    if (/^xl\/(sharedStrings\.xml|worksheets\/sheet\d+\.xml)$/.test(name)) files[name] = decoder.decode(method === 8 ? await inflate(data) : data);
    p += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

const columnIndex = (ref) => [...ref.replace(/\d+/g, "")].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

export async function parseXlsx(buffer) {
  const files = await unzip(buffer);
  const sheetName = Object.keys(files).filter((name) => name.includes("worksheets/")).sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))[0];
  if (!sheetName) throw new Error("no sheet");
  const parse = (xml) => new DOMParser().parseFromString(xml, "application/xml");
  const shared = files["xl/sharedStrings.xml"]
    ? [...parse(files["xl/sharedStrings.xml"]).getElementsByTagName("si")].map((si) => [...si.getElementsByTagName("t")].map((t) => t.textContent).join(""))
    : [];
  const rows = [];
  for (const rowNode of parse(files[sheetName]).getElementsByTagName("row")) {
    const row = [];
    for (const cell of rowNode.getElementsByTagName("c")) {
      const type = cell.getAttribute("t");
      const raw = cell.getElementsByTagName("v")[0]?.textContent ?? "";
      let value = raw;
      if (type === "s") value = shared[Number(raw)] ?? "";
      else if (type === "inlineStr") value = [...cell.getElementsByTagName("t")].map((t) => t.textContent).join("");
      else if (type === "b") value = raw === "1" ? "TRUE" : "FALSE";
      row[columnIndex(cell.getAttribute("r") ?? "A1")] = value;
    }
    rows.push(Array.from(row, (c) => c ?? ""));
  }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ""));
}

// Header text -> one comparable word ("Sub Division Name" -> "subdivisionname").
const headKey = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");

const excelDate = (value) => {
  const raw = String(value ?? "").trim();
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw;
  const isoDateTime = raw.match(/^(\d{4}-\d{2}-\d{2})[ T]/);
  if (isoDateTime) return isoDateTime[1];
  const parts = raw.match(/^(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})$/);
  if (parts) return `${parts[3]}-${parts[2].padStart(2, "0")}-${parts[1].padStart(2, "0")}`;
  const named = raw.match(/^(\d{1,2})-([A-Za-z]{3})-(\d{4})$/);
  if (named) {
    const month = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"].indexOf(named[2].toLowerCase()) + 1;
    if (month) return `${named[3]}-${String(month).padStart(2, "0")}-${named[1].padStart(2, "0")}`;
  }
  const serial = Number(raw);
  if (Number.isFinite(serial) && serial > 1 && serial < 100000) {
    return new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000).toISOString().slice(0, 10);
  }
  return raw;
};

// The portal gives two downloads and both can be uploaded as they are:
//   "My Applications List" (.xlsx): full Status ("Subsidy Disbursal (Disbursed)"), full mobile, no dates.
//   "Vendor My Applications List" (.csv): only the stage ("Subsidy Disbursal"), masked mobile (******4134), all dates.
// The second one's stage is written the way the first one (and the saved MIS) writes it, from its own dates.
export function vendorStatus(stage, { redeemed, disbursed }) {
  if (!stage || stage.includes("(")) return stage;
  const key = headKey(stage);
  if (key === "subsidydisbursal") return `${stage} (${disbursed ? "Disbursed" : "Pending"})`;
  if (key === "subsidyrequest") return `${stage} (${redeemed ? "Redeemed" : "Not Redeemed"})`;
  if (["uploadagreement", "installation", "inspection"].includes(key)) return `${stage} (Pending)`;
  return stage;
}

// "3.000" -> "3", "3.480" -> "3.48": the two downloads and the saved rows then compare equal.
const plainNumber = (value) => (/^\d+\.\d+$/.test(value) ? value.replace(/\.?0+$/, "") : value);

// File -> one normalized row per BP SC Number. The five subsidy columns are optional; when absent, status transitions
// still drive the workflow but the missing portal value stays blank.
export async function readMisRows(file) {
  const name = file.name.toLowerCase();
  let rows;
  if (name.endsWith(".xlsx")) rows = await parseXlsx(await file.arrayBuffer());
  else if (name.endsWith(".csv") || name.endsWith(".txt")) rows = parseCsv(await file.text());
  else throw new Error("Upload a .csv or .xlsx file (use Export Template for the right format).");
  if (rows.length < 2) throw new Error("The file has no data rows.");

  const heads = rows[0].map(headKey);
  // The first header that is one of these names (the old "BP SC Number" header still works for the number).
  const find = (...names) => heads.findIndex((h) => names.includes(h));
  const index = {
    bp: find("consumernumber", "bpscnumber", "bpsc", "scnumber"),
    discomName: find("discomname", "discom"),
    subDivisionName: find("subdivisionname", "subdivision"),
    consumerName: find("consumername", "customername"),
    mobileNo: find("mobileno", "mobilenumber", "mobile", "mobilenoofconsumer"),
    proposedCapacity: find("proposedcapacitykwp", "proposedcapacity", "capacity", "proposedpvcapacitykwp"),
    status: find("status", "currentstatusofapplication"),
    portalApprovalDate: find("portalapprovaldate", "inspectionapprovaldate", "inspectiondate"),
    subsidyRedeemDate: find("subsidyredeemdate", "redeemdate"),
    subsidyReference: find("subsidyreference", "subsidyreferenceno", "subsidyref"),
    centralDisbursalDate: find("centraldisbursaldate", "centralsubsidydate", "subsidydisburseddate"),
    stateDisbursalDate: find("statedisbursaldate", "statesubsidydate"),
  };
  const vendorFile = heads.includes("currentstatusofapplication");
  const inspectionStatus = find("inspectionstatusapprovedreturn", "inspectionstatus");
  const required = [
    ["bp", "bp_sc_number"],
    ["discomName", "discom_name"],
    ["subDivisionName", "sub_division_name"],
    ["consumerName", "customer_name"],
    ["mobileNo", "mobile_number"],
    ["proposedCapacity", "proposed_capacity"],
    ["status", "status"],
  ];
  const missingHeaders = required.filter(([key]) => index[key] < 0).map(([, label]) => label);
  if (missingHeaders.length) throw new Error(`Missing required MIS columns: ${missingHeaders.join(", ")}. Use Export Template.`);
  const cell = (row, i) => (i >= 0 ? String(row[i] ?? "").trim() : "");
  const numberCell = (row, i) => cell(row, i).replace(/^'/, "").replace(/\.0+$/, "");
  // A date / reference column the file does not have is left out (undefined): the server then keeps the saved value.
  const dateCell = (row, i) => (i >= 0 ? excelDate(cell(row, i)) : undefined);
  const parsed = rows.slice(1).map((row) => ({
    bp: numberCell(row, index.bp),
    discomName: cell(row, index.discomName),
    subDivisionName: cell(row, index.subDivisionName),
    consumerName: cell(row, index.consumerName),
    mobileNo: numberCell(row, index.mobileNo),
    proposedCapacity: plainNumber(cell(row, index.proposedCapacity)),
    status: cell(row, index.status),
    portalApprovalDate: dateCell(row, index.portalApprovalDate),
    subsidyRedeemDate: dateCell(row, index.subsidyRedeemDate),
    subsidyReference: index.subsidyReference >= 0 ? cell(row, index.subsidyReference) : undefined,
    centralDisbursalDate: dateCell(row, index.centralDisbursalDate),
    stateDisbursalDate: dateCell(row, index.stateDisbursalDate),
  }));
  if (!vendorFile) return parsed;
  return parsed.map((item, i) => {
    // "Inspection Date" is also filled when the inspection was returned, and an old "Subsidy Redeem Date" stays on an
    // application that was sent back to Installation / Inspection: neither is an approval or a redeem then.
    const approved = inspectionStatus < 0 || headKey(cell(rows[i + 1], inspectionStatus)) === "approved";
    const inSubsidy = headKey(item.status).startsWith("subsidy");
    const dates = {
      portalApprovalDate: approved ? item.portalApprovalDate : "",
      subsidyRedeemDate: inSubsidy ? item.subsidyRedeemDate : "",
      centralDisbursalDate: inSubsidy ? item.centralDisbursalDate : "",
    };
    return {
      ...item, ...dates,
      status: vendorStatus(item.status, { redeemed: dates.subsidyRedeemDate, disbursed: dates.centralDisbursalDate }),
      statusFromStage: true, // this file cannot tell "Subsidy Request (Return)" from "(Redeemed)"
    };
  });
}

// The seven required columns of a parsed row: [row key, template header, label].
export const MIS_REQUIRED = [
  ["bp", "bp_sc_number", "BP SC Number"],
  ["discomName", "discom_name", "Discom Name"],
  ["subDivisionName", "sub_division_name", "Sub Division Name"],
  ["consumerName", "customer_name", "Customer Name"],
  ["mobileNo", "mobile_number", "Mobile Number"],
  ["proposedCapacity", "proposed_capacity", "Proposed Capacity (kWp)"],
  ["status", "status", "Status"],
];

// Row keys of the required columns that are blank in this row.
export const misRowMissing = (row) => MIS_REQUIRED.filter(([key]) => !String(row[key] ?? "").trim()).map(([key]) => key);

// Same as readMisRows, but refuses a file that has a blank required value (the older all-or-nothing check).
export async function readMisFile(file) {
  const parsed = await readMisRows(file);
  const invalid = parsed.flatMap((row, rowIndex) => {
    const missing = MIS_REQUIRED.filter(([key]) => !row[key]).map(([, , label]) => label);
    return missing.length ? [`row ${rowIndex + 2}: ${missing.join(", ")}`] : [];
  });
  if (invalid.length) {
    const shown = invalid.slice(0, 5).join("; ");
    throw new Error(`Required MIS values are blank (${shown}${invalid.length > 5 ? `; and ${invalid.length - 5} more row(s)` : ""}).`);
  }
  return parsed;
}

// Does the MIS row say the consumer is logged in? The portal's Status is the stage of an application that already
// exists ("Upload Agreement (Pending)", "Installation (Pending)" ...), so a consumer in the file counts as logged in
// unless the Status clearly says not logged in / rejected / cancelled.
export function misLoggedIn(row) {
  const status = String(row?.status ?? "").toLowerCase().replace(/[^a-z]/g, "");
  return !/^(notlogged|notloggedin|loginpending|loginhold|no|n|false|rejected|cancel)/.test(status);
}
