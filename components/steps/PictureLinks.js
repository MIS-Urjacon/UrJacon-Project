"use client";
import { useEffect, useState } from "react";
import FileViewer from "@/components/steps/FileViewer";
import { VIEWABLE, printFiles } from "@/components/steps/CaseDocuments";

// Mounted once in the app frame (components/Shell.js): a click on any link to an uploaded picture (`/api/files/...jpg|png|webp|gif`,
// the file chips of every upload, the Document Verification / Issues popups, the table cells ...) opens the picture in the viewer
// on this page instead of a new tab. Links already handled by a component (it called preventDefault), ctrl / cmd / shift / middle
// clicks, Download links and PDFs are left alone, so they behave exactly as before. The other pictures in the same cell / list /
// section are put in the viewer too, so swiping moves between them.
const isPicture = (a) => {
  if (!a || !a.getAttribute("href") || a.hasAttribute("download")) return false;
  try {
    const url = new URL(a.href, window.location.href);
    return url.origin === window.location.origin && url.pathname.startsWith("/api/files/") && VIEWABLE.test(url.pathname);
  } catch {
    return false;
  }
};
const labelOf = (a) => (a.getAttribute("title") || a.getAttribute("aria-label") || a.textContent || "Picture").replace(/^Open\s+/i, "").trim() || "Picture";
const toFile = (a) => {
  const url = new URL(a.href, window.location.href);
  return { url: url.pathname + url.search, label: labelOf(a), name: decodeURIComponent(url.pathname.split("/").pop() ?? "") };
};

export default function PictureLinks() {
  const [view, setView] = useState(null); // { files, start }
  useEffect(() => {
    const onClick = (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const a = event.target instanceof Element ? event.target.closest("a") : null;
      if (!isPicture(a)) return;
      event.preventDefault();
      const scope = a.closest("td, li, ul, ol, section, form, [role=dialog]") ?? a.parentElement;
      const links = [...(scope?.querySelectorAll("a[href]") ?? [a])].filter(isPicture);
      const files = [];
      const seen = new Set();
      for (const link of links.includes(a) ? links : [a]) {
        const file = toFile(link);
        if (!seen.has(file.url)) { seen.add(file.url); files.push(file); }
      }
      setView({ files, start: toFile(a).url });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  if (!view) return null;
  return (
    <FileViewer
      files={view.files}
      startUrl={view.start}
      onClose={() => setView(null)}
      downloadName={(file) => file.name}
      onPrint={(file) => printFiles([file], file.label)}
    />
  );
}
