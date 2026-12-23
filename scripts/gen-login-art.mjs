import fs from "fs";
let seed = 110;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const R = (a, b) => a + (b - a) * rnd();
const f1 = (n) => +(+n).toFixed(1);
const ink = 'class="lg-ink"';
function tree(x, y, len, ang, depth, w) {
  let s = "";
  const go = (x, y, len, ang, depth, w) => {
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    const cx = (x + x2) / 2 + R(-4, 4), cy = (y + y2) / 2 + R(-4, 4);
    s += `<path d="M${f1(x)} ${f1(y)}Q${f1(cx)} ${f1(cy)} ${f1(x2)} ${f1(y2)}" stroke-width="${f1(w)}"/>`;
    if (depth === 0) {
      for (let k = 0; k < 2; k++) {
        const a = ang + R(-1.4, 1.4), lx = x2 + Math.cos(a) * R(3, 11), ly = y2 + Math.sin(a) * R(3, 11), rot = (a * 180) / Math.PI;
        s += `<ellipse class="lg-leaf" cx="${f1(lx)}" cy="${f1(ly)}" rx="${f1(R(3.5, 6))}" ry="${f1(R(1.6, 2.6))}" transform="rotate(${f1(rot)} ${f1(lx)} ${f1(ly)})"/>`;
      }
      return;
    }
    const n = depth > 3 ? 2 : 3;
    for (let k = 0; k < n; k++) go(x2, y2, len * R(0.66, 0.8), ang + (k - (n - 1) / 2) * R(0.42, 0.62) + R(-0.15, 0.15), depth - 1, w * 0.68);
  };
  go(x, y, len, ang, depth, w);
  return `<g class="lg-tree" style="transform-origin:${x}px ${y}px">${s}</g>`;
}
let ticks = "";
for (let h = 6; h <= 18; h++) {
  const a = Math.PI - ((h - 6) / 12) * Math.PI, r2 = h % 3 ? 240 : 232;
  ticks += `<path d="M${f1(300 + Math.cos(a) * 250)} ${f1(270 - Math.sin(a) * 250)}L${f1(300 + Math.cos(a) * r2)} ${f1(270 - Math.sin(a) * r2)}"/>`;
  if (h % 3 === 0) ticks += `<text x="${f1(300 + Math.cos(a) * (h === 6 || h === 18 ? 222 : 214))}" y="${f1(h === 6 || h === 18 ? 258 : 274 - Math.sin(a) * 214)}">${String(h).padStart(2, "0")}</text>`;
}
const panels = [0, 1, 2, 3].map((i) => { const x = 210 + i * 46; return `<polygon class="lg-pv" points="${x + 8},222 ${x + 46},222 ${x + 40},248 ${x},248"/><path class="lg-cell" d="M${x + 21} 222L${x + 18} 248M${x + 33} 222L${x + 30} 248M${x + 4} 235H${x + 43}"/><path d="M${x + 4} 248v22M${x + 38} 248v22"/>`; }).join("");
const art = `<path d="M50 270A250 250 0 0 1 550 270" stroke-dasharray="2 6"/><g class="lg-ticks">${ticks}</g><path d="M0 270H600" stroke-width="1.4"/><g transform="translate(302 270) scale(1.14) translate(-302 -270)">${panels}</g>${tree(108, 270, 55, -Math.PI / 2, 5, 3.6)}${tree(498, 270, 43, -Math.PI / 2 + 0.06, 4, 2.8)}`;
const out = `// Line art of the sign-in page (sun path arc with hour ticks, solar panels, two trees).
// Generated once from a fixed seed (scripts/gen-login-art.mjs; run: node scripts/gen-login-art.mjs app/login/sunPathArt.js) so the server and the browser draw exactly the same SVG.
// Colours come from the CSS classes of app/login/page.js; the sun and moon are drawn by the page itself.
export const SUN_PATH_ART = ${JSON.stringify(art)};
`;
fs.writeFileSync(process.argv[2], out);
console.log("bytes", out.length, "paths", (art.match(/<path/g) || []).length, "ellipses", (art.match(/<ellipse/g) || []).length);
