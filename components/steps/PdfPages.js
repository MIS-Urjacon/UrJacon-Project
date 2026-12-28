"use client";
import { useEffect, useRef, useState } from "react";

// Shows a PDF page by page inside the app (pdf.js, drawn on canvases), so it looks the same on a phone as on a computer: a phone browser
// cannot show a PDF in a frame. Used by FileViewer. Pages are drawn only when they come near the screen; the page width follows the
// viewer width times `zoom`. The legacy build of pdf.js is used because it also runs on older phone browsers.
//   url: the PDF (same site, /api/files/...)   zoom: 1 = fit the width   onFailed(): the file could not be read

let libPromise;
function loadPdfjs() {
  libPromise ??= import("pdfjs-dist/legacy/build/pdf.mjs").then((pdfjs) => {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.min.mjs", import.meta.url).toString();
    return pdfjs;
  });
  return libPromise;
}

// The first page of a chosen PDF as a JPEG file (the quotation can only draw pictures).
export async function pdfFirstPageImage(file) {
  const pdfjs = await loadPdfjs();
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const page = await (await task.promise).getPage(1);
    const base = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1600 / Math.max(base.width, base.height) });
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    await page.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
    if (!blob) throw new Error("no picture");
    return new File([blob], file.name.replace(/\.pdf$/i, "") + ".jpg", { type: "image/jpeg" });
  } finally {
    task.destroy?.();
  }
}

function PdfPage({ doc, number, width, ratio }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const [near, setNear] = useState(false);
  const [height, setHeight] = useState(Math.round(width * ratio));

  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") { setNear(true); return; }
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "800px 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!near || !width) return;
    let task;
    let cancelled = false;
    (async () => {
      const page = await doc.getPage(number);
      if (cancelled) return;
      const base = page.getViewport({ scale: 1 });
      const scale = width / base.width;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: scale * dpr });
      const el = canvas.current;
      if (!el) return;
      el.width = Math.floor(viewport.width);
      el.height = Math.floor(viewport.height);
      el.style.width = `${Math.floor(width)}px`;
      el.style.height = `${Math.floor(viewport.height / dpr)}px`;
      setHeight(Math.floor(viewport.height / dpr));
      task = page.render({ canvasContext: el.getContext("2d"), viewport });
      await task.promise.catch(() => {});
    })().catch(() => {});
    return () => { cancelled = true; task?.cancel(); };
  }, [near, width, doc, number]);

  return (
    <div ref={wrap} className="mx-auto mb-3 bg-white shadow" style={{ width, minHeight: height }}>
      <canvas ref={canvas} className="block" />
    </div>
  );
}

export default function PdfPages({ url, zoom = 1, onFailed }) {
  const box = useRef(null);
  const [doc, setDoc] = useState(null);
  const [ratio, setRatio] = useState(1.414);
  const [boxWidth, setBoxWidth] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => setBoxWidth(el.clientWidth);
    measure();
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(el);
    return () => observer?.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loaded;
    (async () => {
      const pdfjs = await loadPdfjs();
      loaded = pdfjs.getDocument({ url, withCredentials: true });
      const pdf = await loaded.promise;
      if (cancelled) return;
      const first = await pdf.getPage(1);
      const view = first.getViewport({ scale: 1 });
      if (cancelled) return;
      setRatio(view.height / view.width);
      setDoc(pdf);
      setLoading(false);
    })().catch(() => { if (!cancelled) { setLoading(false); onFailed?.(); } });
    return () => { cancelled = true; loaded?.destroy?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  // The viewer mounts this component with key={url}, so its state starts fresh for every file.
  const width = Math.max(0, Math.floor((boxWidth - 16) * zoom));
  return (
    <div ref={box} className="w-full">
      {loading && <div className="py-10 text-center text-sm text-white/70">Loading PDF...</div>}
      {doc && width > 0 && (
        <div className="py-2" style={{ width: width + 16 }}>
          {Array.from({ length: doc.numPages }, (_, i) => (
            <PdfPage key={`${url}-${i}`} doc={doc} number={i + 1} width={width} ratio={ratio} />
          ))}
        </div>
      )}
    </div>
  );
}
