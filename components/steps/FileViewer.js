"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PdfPages from "@/components/steps/PdfPages";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Printer, X, ZoomIn, ZoomOut } from "lucide-react";

// Full-screen picture viewer for the document icons (RowDocuments, CaseDocuments): the picture opens on the page instead of a new
// browser tab, which is easier on a phone. Only the picture on screen is requested (no preloading of the neighbours), so the
// bandwidth used is the same as opening each file in its own tab. A PDF is drawn page by page inside the viewer (pdf.js, PdfPages),
// so it also opens in the app on a phone.
//   files: [{ label, name, url }] (pictures only)   startUrl: the one to show first   onClose()
//   downloadName(file) -> file name for Download   onPrint(file) -> print that picture
const PDF = /\.pdf$/i; // a PDF is drawn page by page (PdfPages) instead of a picture
const MIN = 1;
const MAX = 4;
const bar = "inline-flex h-9 w-9 items-center justify-center rounded-lg text-white/90 transition hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent";

export default function FileViewer({ files, startUrl, onClose, downloadName, onPrint }) {
  const [index, setIndex] = useState(() => Math.max(0, files.findIndex((file) => file.url === startUrl)));
  const [zoom, setZoom] = useState(1);
  const [failed, setFailed] = useState(false);
  const touch = useRef(null);
  const file = files[index];
  const many = files.length > 1;
  const isPdf = Boolean(file) && PDF.test(file.url);

  const go = useCallback((step) => {
    setIndex((value) => Math.min(files.length - 1, Math.max(0, value + step)));
    setZoom(1);
    setFailed(false);
  }, [files.length]);
  const zoomBy = useCallback((step) => setZoom((value) => Math.min(MAX, Math.max(MIN, Math.round((value + step) * 10) / 10))), []);

  useEffect(() => {
    // Captured first so Escape closes only the viewer, not the popup the viewer was opened from.
    const onKey = (event) => {
      if (event.key === "Escape") { event.stopPropagation(); onClose(); }
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "+" || event.key === "=") zoomBy(0.5);
      else if (event.key === "-") zoomBy(-0.5);
    };
    window.addEventListener("keydown", onKey, true);
    const before = { overflow: document.body.style.overflow, padding: document.body.style.paddingRight };
    const gap = window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (gap > 0) document.body.style.paddingRight = `${gap}px`;
    return () => {
      window.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = before.overflow;
      document.body.style.paddingRight = before.padding;
    };
  }, [onClose, go, zoomBy]);

  if (!file || typeof document === "undefined") return null;

  const onTouchStart = (event) => { touch.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null; };
  const onTouchEnd = (event) => {
    const start = touch.current;
    touch.current = null;
    if (!start || zoom > 1 || !many || isPdf) return; // while zoomed in, a swipe pans the picture
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={file.label} className="anim-fade fixed inset-0 z-[70] flex flex-col bg-black/90">
      <div className="flex items-center gap-2 px-3 py-2 text-white">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium">{file.label}</div>
          <div className="text-xs text-white/60">{many ? `${index + 1} of ${files.length}` : " "}</div>
        </div>
        <button type="button" onClick={() => zoomBy(-0.5)} disabled={zoom <= MIN} aria-label="Zoom out" title="Zoom out" className={bar}><ZoomOut size={18} /></button>
        <button type="button" onClick={() => zoomBy(0.5)} disabled={zoom >= MAX} aria-label="Zoom in" title="Zoom in" className={bar}><ZoomIn size={18} /></button>
        <a href={file.url} download={downloadName?.(file)} aria-label="Download" title="Download" className={bar}><Download size={18} /></a>
        {onPrint && <button type="button" onClick={() => onPrint(file)} aria-label="Print" title="Print" className={`${bar} hidden sm:inline-flex`}><Printer size={18} /></button>}
        <a href={file.url} target="_blank" rel="noreferrer" aria-label="Open in a new tab" title="Open in a new tab" className={`${bar} hidden sm:inline-flex`}><ExternalLink size={18} /></a>
        <button type="button" onClick={onClose} aria-label="Close" title="Close" className={bar}><X size={20} /></button>
      </div>

      <div
        className="relative min-h-0 flex-1 overflow-auto overscroll-contain"
        onClick={(event) => event.target === event.currentTarget && zoom === 1 && onClose()}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className={isPdf ? "min-h-full min-w-full" : "flex min-h-full min-w-full items-center justify-center p-2"} style={zoom > 1 && !isPdf ? { width: `${zoom * 100}%` } : undefined}>
          {isPdf && !failed ? (
            <PdfPages key={file.url} url={file.url} zoom={zoom} onFailed={() => setFailed(true)} />
          ) : failed ? (
            <div className="text-center text-sm text-white/80">
              Could not load this file.
              <a href={file.url} target="_blank" rel="noreferrer" className="ml-2 underline">Open in a new tab</a>
            </div>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={file.url}
              src={file.url}
              alt={file.label}
              draggable={false}
              onError={() => setFailed(true)}
              onDoubleClick={() => setZoom((value) => (value > 1 ? 1 : 2.5))}
              className={zoom > 1 ? "h-auto w-full select-none" : "max-h-[calc(100dvh-64px)] max-w-full select-none object-contain"}
            />
          )}
        </div>
        {many && index > 0 && (
          <button type="button" onClick={() => go(-1)} aria-label="Previous" className="fixed left-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 sm:inline-flex"><ChevronLeft size={22} /></button>
        )}
        {many && index < files.length - 1 && (
          <button type="button" onClick={() => go(1)} aria-label="Next" className="fixed right-2 top-1/2 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/70 sm:inline-flex"><ChevronRight size={22} /></button>
        )}
      </div>
    </div>,
    document.body,
  );
}
