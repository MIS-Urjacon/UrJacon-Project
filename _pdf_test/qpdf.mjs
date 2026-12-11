import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { loadUpload } from "../lib/db.js";

// Turns the finished quotation document (the 11 pages as standalone HTML) into a PDF with headless Chrome.
// Vercel / AWS: the Chromium of @sparticuz/chromium. Own computer: the installed Chrome or Edge (or CHROME_PATH).

const LOCAL_BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);

async function launch() {
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    const chromium = (await import("@sparticuz/chromium")).default;
    return puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: "shell" });
  }
  const executablePath = LOCAL_BROWSERS.find((p) => existsSync(p));
  if (!executablePath) throw new Error("No Chrome or Edge found to make the PDF. Set CHROME_PATH in .env.");
  return puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox", "--disable-gpu"] });
}

// The document points at its pictures with addresses of this site (/proposal/img/logo.png from the public folder, /api/files/...
// from the bucket). The PDF is made without a site address and without a login, so those pictures would be missing: each one
// is read here and put into the document itself. Pictures that are already embedded (data:) or on another site stay as they are.
const IMAGE_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml" };
const PUBLIC_DIR = path.join(process.cwd(), "public");

async function localImage(url) {
  const clean = url.split(/[?#]/)[0];
  const ext = clean.split(".").pop().toLowerCase();
  const type = IMAGE_TYPES[ext];
  if (!type) return null;
  let buffer = null;
  if (clean.startsWith("/api/files/")) {
    const name = decodeURIComponent(clean.slice("/api/files/".length));
    if (/^[A-Za-z0-9/_.-]+$/.test(name) && !name.includes("..")) buffer = await loadUpload(name).catch(() => null);
  } else {
    const file = path.join(PUBLIC_DIR, decodeURIComponent(clean));
    if (file.startsWith(PUBLIC_DIR + path.sep)) buffer = await readFile(file).catch(() => null);
  }
  return buffer ? `data:${type};base64,${buffer.toString("base64")}` : null;
}

export async function embedLocalImages(html) {
  const urls = [...new Set([...html.matchAll(/\s(?:src|href|poster)=["'](\/(?!\/)[^"'\s>]+)["']/g)].map((m) => m[1]))];
  const found = new Map();
  await Promise.all(urls.map(async (url) => { const data = await localImage(url); if (data) found.set(url, data); }));
  let out = html;
  for (const [url, data] of found) out = out.split(`"${url}"`).join(`"${data}"`).split(`'${url}'`).join(`'${data}'`);
  return out;
}

export async function htmlToPdf(source) {
  const html = await embedLocalImages(source);
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 30000 });
    // every picture must be drawn before the PDF is made
    await page.evaluate(() => Promise.all([document.fonts?.ready, ...[...document.images].map((img) => (img.complete ? null : new Promise((done) => { img.onload = img.onerror = done; })))]));
    await page.emulateMediaType("print");
    const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true, timeout: 60000 });
    return Buffer.from(pdf);
  } finally {
    await browser.close().catch(() => {});
  }
}
