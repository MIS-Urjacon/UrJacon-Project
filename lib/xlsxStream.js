// Reads a large .xlsx in the browser without a library and without loading the whole sheet at once:
// the sheet XML (hundreds of MB for ~2 lakh rows) is inflated as a stream and handed out row by row.
// .xlsx = a zip; the browser's DecompressionStream inflates each part.

const decodeEntities = (s) =>
  s.indexOf("&") < 0
    ? s
    : s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e) => {
        if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
        return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[e.toLowerCase()];
      });

// Zip directory: { "xl/worksheets/sheet1.xml": { method, start, size } }
function readZip(buffer) {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  let end = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 70000); i--) if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error("This is not an .xlsx file.");
  const count = view.getUint16(end + 10, true);
  let p = view.getUint32(end + 16, true);
  const decoder = new TextDecoder();
  const entries = {};
  for (let n = 0; n < count && view.getUint32(p, true) === 0x02014b50; n++) {
    const method = view.getUint16(p + 10, true);
    const size = view.getUint32(p + 20, true);
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const local = view.getUint32(p + 42, true);
    const name = decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength));
    const start = local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
    entries[name] = { method, start, size };
    p += 46 + nameLength + extraLength + commentLength;
  }
  return { bytes, entries };
}

function textStream(zip, name) {
  const e = zip.entries[name];
  if (!e) throw new Error(`The file has no ${name}.`);
  let stream = new Blob([zip.bytes.subarray(e.start, e.start + e.size)]).stream();
  if (e.method === 8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
  return stream.pipeThrough(new TextDecoderStream());
}
async function readText(zip, name) {
  const parts = [];
  const reader = textStream(zip, name).getReader();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return parts.join("");
    parts.push(value);
  }
}

const colIndex = (ref) => {
  let n = 0;
  for (const ch of ref) {
    const c = ch.charCodeAt(0);
    if (c < 65 || c > 90) break;
    n = n * 26 + c - 64;
  }
  return n - 1;
};

function parseRow(xml, shared) {
  const cells = [];
  let next = 0;
  const re = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let m;
  while ((m = re.exec(xml))) {
    const attrs = m[1];
    const ref = /\br="([A-Z]+)\d*"/.exec(attrs);
    const i = ref ? colIndex(ref[1]) : next;
    next = i + 1;
    const type = /\bt="(\w+)"/.exec(attrs)?.[1];
    const inner = m[2] ?? "";
    let value = "";
    if (type === "inlineStr") value = [...inner.matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decodeEntities(t[1])).join("");
    else {
      const v = /<v>([\s\S]*?)<\/v>/.exec(inner)?.[1] ?? "";
      value = type === "s" ? shared[Number(v)] ?? "" : type === "b" ? (v === "1" ? "TRUE" : "FALSE") : decodeEntities(v);
    }
    cells[i] = value;
  }
  return Array.from(cells, (c) => c ?? "");
}

// Opens the workbook: { sheets: [{ name, path }], shared } (shared strings are read once).
export async function openXlsx(file) {
  const zip = readZip(await file.arrayBuffer());
  const workbook = await readText(zip, "xl/workbook.xml");
  const rels = zip.entries["xl/_rels/workbook.xml.rels"] ? await readText(zip, "xl/_rels/workbook.xml.rels") : "";
  const targets = Object.fromEntries([...rels.matchAll(/<Relationship\b[^>]*>/g)].map((r) => [/\bId="([^"]+)"/.exec(r[0])?.[1], /\bTarget="([^"]+)"/.exec(r[0])?.[1]]));
  const sheets = [...workbook.matchAll(/<sheet\b[^>]*>/g)].map((s, i) => {
    const name = decodeEntities(/\bname="([^"]*)"/.exec(s[0])?.[1] ?? `Sheet${i + 1}`);
    const target = targets[/\br:id="([^"]+)"/.exec(s[0])?.[1]] ?? `worksheets/sheet${i + 1}.xml`;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target.replace(/^\.\//, "")}`;
    return { name, path };
  }).filter((s) => zip.entries[s.path]);
  let shared = [];
  if (zip.entries["xl/sharedStrings.xml"]) {
    const xml = await readText(zip, "xl/sharedStrings.xml");
    shared = [...xml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map((si) =>
      [...si[1].replace(/<rPh\b[\s\S]*?<\/rPh>/g, "").matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decodeEntities(t[1])).join("")
    );
  }
  return { zip, sheets, shared };
}

// Calls onRow(cells, rowNumber) for every row of the sheet (awaiting it, so the reading pauses while a
// batch is saved). Return false from onRow to stop. maxRows stops early (to read only the header).
export async function eachRow(book, sheet, onRow, maxRows = Infinity) {
  const reader = textStream(book.zip, sheet.path).getReader();
  let buffer = "";
  let count = 0;
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (value) buffer += value;
      let end;
      while ((end = buffer.indexOf("</row>")) >= 0) {
        const startTag = buffer.lastIndexOf("<row", end);
        const rowXml = buffer.slice(startTag, end);
        buffer = buffer.slice(end + 6);
        const rowNumber = Number(/^<row\b[^>]*\br="(\d+)"/.exec(rowXml)?.[1]) || count + 1;
        count++;
        if ((await onRow(parseRow(rowXml, book.shared), rowNumber)) === false || count >= maxRows) return;
      }
      if (done) return;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
}
