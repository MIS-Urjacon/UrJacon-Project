// Reads the Login MIS file (CSV or Excel .xlsx) in the browser and gives the template to download.
// No library: CSV is parsed here, and .xlsx (a zip of XML files) is opened with the browser's own
// DecompressionStream. Old .xls files are not supported (save them as .xlsx or .csv).

// The portal's MIS export. "Consumer Number" is the BP SC Number.
export const MIS_COLUMNS = [
  "Application Number", "Discom Name", "Circle Name", "Division Name", "Sub Division Name", "Consumer Number", "Consumer Name",
  "Mobile No.", "Proposed Capacity (kWp)", "Status", "Submitted On", "Reverification", "Duplicate Sr. No.",
];

// Header + one example row (its Consumer Number matches no case, so it can stay or be deleted).
export const MIS_TEMPLATE_ROWS = [
  MIS_COLUMNS,
  ["PMSG2026000000", "Example Discom", "Example Circle", "Example Division", "Example Sub Division", "1000000000", "Example row: delete it and add your own",
    "9000000000", "3", "Logged In", "2026-11-22", "", ""],
];

export function downloadMisTemplate() {
  const csv = MIS_TEMPLATE_ROWS.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(",")).join("\r\n");
  // The byte-order mark makes Excel open it as UTF-8.
  const url = URL.createObjectURL(new Blob([`﻿${csv}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "login-mis-template.csv";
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

// Excel stores dates as day numbers: 46000 -> 2025-12-09.
const fromSerial = (value) => new Date(Math.round((Number(value) - 25569) * 86400000)).toISOString().slice(0, 10);

// Header text -> one comparable word ("Sub Division Name" -> "subdivisionname").
const headKey = (text) => String(text).toLowerCase().replace(/[^a-z0-9]/g, "");

// File -> [{ bp (Consumer Number), applicationNo, discomName, circleName, divisionName, subDivisionName, consumerName, mobileNo,
// proposedCapacity, status, submittedOn, reverification, duplicateSrNo }]; throws a readable Error.
export async function readMisFile(file) {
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
    applicationNo: find("applicationnumber", "applicationno"),
    discomName: find("discomname", "discom"),
    circleName: find("circlename", "circle"),
    divisionName: find("divisionname", "division"),
    subDivisionName: find("subdivisionname", "subdivision"),
    consumerName: find("consumername", "customername"),
    mobileNo: find("mobileno", "mobilenumber", "mobile"),
    proposedCapacity: find("proposedcapacitykwp", "proposedcapacity", "capacity"),
    status: find("status"),
    submittedOn: find("submittedon", "submitteddate"),
    reverification: find("reverification"),
    duplicateSrNo: find("duplicatesrno", "duplicateserialno"),
  };
  if (index.bp < 0) throw new Error('The first row must have a "Consumer Number" column (the BP SC Number). Use Export Template.');
  const cell = (row, i) => (i >= 0 ? String(row[i] ?? "").trim() : "");
  return rows.slice(1).map((row) => {
    const rawDate = cell(row, index.submittedOn);
    return {
      bp: cell(row, index.bp).replace(/\.0+$/, ""),
      applicationNo: cell(row, index.applicationNo),
      discomName: cell(row, index.discomName),
      circleName: cell(row, index.circleName),
      divisionName: cell(row, index.divisionName),
      subDivisionName: cell(row, index.subDivisionName),
      consumerName: cell(row, index.consumerName),
      mobileNo: cell(row, index.mobileNo).replace(/\.0+$/, ""),
      proposedCapacity: cell(row, index.proposedCapacity),
      status: cell(row, index.status),
      submittedOn: /^\d{5}(\.\d+)?$/.test(rawDate) ? fromSerial(rawDate) : rawDate,
      reverification: cell(row, index.reverification),
      duplicateSrNo: cell(row, index.duplicateSrNo),
    };
  }).filter((row) => row.bp);
}

// Does the MIS row say the consumer is logged in? The portal's Status is the stage of an application that already
// exists ("Upload Agreement (Pending)", "Installation (Pending)", "Subsidy Disbursal (Disbursed)" ...), so any status counts
// as logged in unless it clearly says not logged in / rejected / cancelled. With no status, an application number or
// submitted date means logged in.
export function misLoggedIn(row) {
  const status = row.status.toLowerCase().replace(/[^a-z]/g, "");
  if (status) return !/^(notlogged|notloggedin|loginpending|loginhold|no|n|false|rejected|cancel)/.test(status);
  return Boolean(row.applicationNo || row.submittedOn);
}
