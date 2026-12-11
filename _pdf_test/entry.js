import { DEF, renderDocument } from "../lib/proposal/engine.js";
import { DOC_CSS, PAGES_HTML } from "../lib/proposal/docHtml.js";
const SRC = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,400;0,500;0,600;0,700;0,800;1,600&display=swap"><style>${DOC_CSS}</style></head><body><div class="pages" id="pages">${PAGES_HTML}</div></body></html>`;
window.__make = (state, media) => new Promise((resolve) => {
  const f = document.createElement("iframe"); f.style.cssText = "position:fixed;left:-10000px;width:794px;height:1123px;visibility:hidden";
  f.onload = () => { renderDocument(f.contentDocument, { ...DEF, ...state }, media ?? {}); resolve("<!doctype html>\n" + f.contentDocument.documentElement.outerHTML); };
  f.srcdoc = SRC; document.body.appendChild(f);
});
