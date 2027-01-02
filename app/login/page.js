"use client";
import { useEffect, useState } from "react";
import { Eye, EyeOff, LogIn, Lock, Moon, Sun, User } from "lucide-react";
import { Button } from "@/components/ui";
import { useTheme } from "@/lib/useTheme";
import { SUN_PATH_ART } from "./sunPathArt";
import { litPath, moonNow } from "./moon";
import { OFFICE_ONLY_MESSAGE } from "@/lib/officeIp";

// Sign-in page, "Editorial" layout (owner choice, 2026-12-23) in the app's own look: Geist, the slate palette and the
// brand teal. Left: the headline and the sun path (the sun sits at today's time; the real moon and stars in dark mode).
// Right: the form, built from the app's own `.field` inputs and `Button`, so it matches every popup and follows
// dark-mode.css. On a phone the drawing is the background and the form floats over it. The left half's styles are LOGIN_CSS below; light / dark follow
// the app's "dark" class on <html> (lib/useTheme.js, the same switch as the top bar).

// A few stars around the moon, dark mode only (fixed, so server and browser draw the same).
// Sun rays: long and short in turn, thin triangles around the disc (rounded, so server and browser match).
const RAYS = Array.from({ length: 24 }, (_, i) => {
  const at = (deg, r) => `${(Math.cos((deg * Math.PI) / 180) * r).toFixed(2)},${(Math.sin((deg * Math.PI) / 180) * r).toFixed(2)}`;
  const deg = i * 15;
  return `${at(deg - 3.2, 23)} ${at(deg, i % 2 ? 31 : 39)} ${at(deg + 3.2, 23)}`;
});

// The drawing in two layers, so the sun passes in front of its own path and behind the panels and trees.
const PATH_END = SUN_PATH_ART.indexOf("</g>") + 4; // the arc and the hour ticks come first in the drawing
const SUN_PATH = SUN_PATH_ART.slice(0, PATH_END);
const SCENE = SUN_PATH_ART.slice(PATH_END);

const STARS = [[80, 60, 1.2], [150, 24, 0.9], [236, 70, 1.1], [330, 14, 0.8], [372, 52, 1.3], [470, 30, 0.9], [520, 78, 1.1], [566, 40, 0.8], [400, 120, 0.7], [190, 110, 0.8]];

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const { theme, toggle } = useTheme();
  const [sun, setSun] = useState(null); // position on the arc, worked out from the clock after mount
  const [today, setToday] = useState("");
  const [moon, setMoon] = useState(null); // the real moon right now (./moon.js)

  useEffect(() => {
    const place = () => {
      const now = new Date();
      const t = Math.min(Math.max((now.getHours() + now.getMinutes() / 60 - 6) / 12, 0), 1); // 06:00 left, 18:00 right
      const a = Math.PI - t * Math.PI;
      setSun({ x: +(300 + Math.cos(a) * 250).toFixed(1), y: +(270 - Math.sin(a) * 250).toFixed(1) });
      const m = moonNow(now);
      const ma = Math.PI - m.t * Math.PI; // the moon travels the same arc, from its rise to its set
      setMoon({ ...m, x: +(300 + Math.cos(ma) * 250).toFixed(1), y: +(270 - Math.sin(ma) * 250).toFixed(1) });
      setToday(now.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }));
    };
    place();
    const id = setInterval(place, 5 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  // Sent here by proxy.js: an "office only" user outside the office network.
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("office")) return undefined;
    const id = setTimeout(() => setError(OFFICE_ONLY_MESSAGE), 0);
    return () => clearTimeout(id);
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        cache: "no-store",
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        setError((await res.json()).error ?? "Could not sign in");
        return;
      }

      // Confirm that the browser accepted the cookie before leaving the login page.
      // This avoids a redirect loop on mobile browsers and WebViews using a LAN IP.
      const session = await fetch("/api/auth/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!session.ok) {
        setError("Could not save the login session. Please enable cookies and try again.");
        return;
      }

      window.location.replace("/dashboard"); // full load so the app starts with the new session
    } catch {
      setError("Could not connect to the server. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const dark = theme === "dark";

  // Desktop hover glow: the invisible card around the form lights up on the side the mouse is on.
  // The values go straight to CSS variables, so moving the mouse never re-renders the page.
  function glow(e) {
    const card = e.currentTarget.firstElementChild;
    const r = card.getBoundingClientRect();
    if (!r.width || e.pointerType === "touch") return; // no glow on phones / touch
    const x = Math.min(Math.max(e.clientX - r.left, 0), r.width);
    const y = Math.min(Math.max(e.clientY - r.top, 0), r.height);
    card.style.setProperty("--mx", `${x}px`);
    card.style.setProperty("--my", `${y}px`);
    card.style.setProperty("--dx", (x / r.width) * 2 - 1);
    card.style.setProperty("--dy", (y / r.height) * 2 - 1);
  }

  return (
    <div className="lg">
      <style>{LOGIN_CSS}</style>

      <button
        type="button"
        onClick={toggle}
        aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
        title={dark ? "Light mode" : "Dark mode"}
        className="absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
      >
        {dark ? <Sun size={16} /> : <Moon size={16} />}
      </button>

      <section className="lg-left">
        <header className="lg-top">
          <span className="lg-brand">UrjaCon</span>
          <span className="lg-top-mid">PM Surya Ghar · Rooftop solar</span>
          <span className="tabular-nums" suppressHydrationWarning>{today}</span>
        </header>

        <h2 className="lg-hl">
          Apni bijli,
          <br />
          <span>apna control.</span>
        </h2>

        <svg viewBox="0 -22 600 302" className="lg-ill" aria-hidden="true">
          <g className="lg-stars">
            {STARS.map(([x, y, r], i) => (
              <circle key={i} cx={x} cy={y} r={r} style={{ animationDelay: `${(i % 5) * 0.7}s` }} />
            ))}
          </g>
          <g className="lg-art" dangerouslySetInnerHTML={{ __html: SUN_PATH }} />
          {moon?.up && (
            <g className="lg-moon" transform={`translate(${moon.x} ${moon.y})`}>
              <defs>
                <clipPath id="lg-lit"><path d={litPath(moon.lit, 17)} /></clipPath>
                <radialGradient id="lg-moonface" cx="0.5" cy="0.5" r="0.5" fx="0.4" fy="0.38">
                  <stop offset="0" stopColor="#fbfcfe" />
                  <stop offset="0.7" stopColor="#dde3ec" />
                  <stop offset="1" stopColor="#b7c1d0" />
                </radialGradient>
              </defs>
              {/* The dark part stays faintly visible; a waning moon is lit on the left. */}
              <circle className="lg-moon-dark" r="17" />
              <g transform={moon.waxing ? undefined : "scale(-1 1)"}>
                <g clipPath="url(#lg-lit)">
                  <circle r="17" fill="url(#lg-moonface)" />
                  <g className="lg-moon-craters">
                    <circle cx="5" cy="-6" r="3.6" />
                    <circle cx="9" cy="5" r="2.4" />
                    <circle cx="-4" cy="3" r="4.2" />
                    <circle cx="-8" cy="-7" r="2" />
                    <circle cx="1" cy="11" r="1.8" />
                  </g>
                </g>
              </g>
            </g>
          )}
          {sun && (
            <g className="lg-sun" transform={`translate(${sun.x} ${sun.y})`}>
              <defs>
                <radialGradient id="lg-corona">
                  <stop offset="0.3" stopColor="#ffc940" stopOpacity="0.75" />
                  <stop offset="0.55" stopColor="#ffb52e" stopOpacity="0.28" />
                  <stop offset="1" stopColor="#ffa51f" stopOpacity="0" />
                </radialGradient>
                {/* Bright, slightly off-centre core that darkens to orange at the rim, like a ball. */}
                <radialGradient id="lg-disc" cx="0.5" cy="0.5" r="0.5" fx="0.38" fy="0.36">
                  <stop offset="0" stopColor="#fffdf0" />
                  <stop offset="0.32" stopColor="#ffec8f" />
                  <stop offset="0.68" stopColor="#ffc331" />
                  <stop offset="0.9" stopColor="#fba01c" />
                  <stop offset="1" stopColor="#ef8612" />
                </radialGradient>
              </defs>
              <circle className="lg-sun-glow" r="56" fill="url(#lg-corona)" />
              <g className="lg-sun-rays">
                {RAYS.map((points) => <polygon key={points} points={points} />)}
              </g>
              <circle r="19" fill="url(#lg-disc)" />
            </g>
          )}
          <g className="lg-art" dangerouslySetInnerHTML={{ __html: SCENE }} />
        </svg>

        <footer className="lg-facts">
          <div><b>Odisha &amp; Chhattisgarh</b><span>States we serve</span></div>
          <div><b>PM Surya Ghar</b><span>Rooftop solar scheme</span></div>
          <div><b>Lead to handover</b><span>One connected process</span></div>
        </footer>
      </section>

      <main className="lg-right bg-white" onPointerMove={glow}>
        <div className="lg-card">
        <div className="lg-form w-full max-w-sm">
          {/* The logo has its own white background: a white plate keeps it clean in dark mode too. */}
          <div className="-ml-2 inline-block rounded-lg px-2 py-1" style={{ background: "#fff" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/urjacon-logo.png" alt="UrjaCon - apni bijli, apna control" width={906} height={509} className="block h-14 w-auto" />
          </div>
          <div className="mt-1 text-xs text-slate-500">PM Surya Ghar process</div>

          <h1 className="mt-8 text-2xl font-semibold tracking-tight text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Enter your username and password to continue.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Username</span>
              <div className="relative">
                <User size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="field !h-11 !pl-9"
                  autoFocus
                  autoComplete="username"
                  required
                  placeholder="Username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-slate-700">Password</span>
              <div className="relative">
                <Lock size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  className="field !h-11 !px-9"
                  type={show ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShow(!show)}
                  aria-label={show ? "Hide password" : "Show password"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1.5 text-slate-400 hover:text-slate-600"
                >
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error && (
              <div role="alert" className="anim-pop rounded-lg bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{error}</div>
            )}

            <Button type="submit" disabled={busy} className="!h-11 w-full">
              <LogIn size={16} /> {busy ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">Need access? Contact your administrator.</p>
        </div>
        </div>
      </main>
    </div>
  );
}

// Colours are the app's own: background / foreground of globals.css, the slate scale, brand teal #2fa89a / #1f8579
// (#4fc7b8 in dark, as in dark-mode.css). The sun keeps the logo's warm yellow.
const LOGIN_CSS = `
.lg{--bg:#f5f7f9;--ink:#1b2430;--soft:#64748b;--line:#e2e8f0;--art:#334155;--brand:#1f8579;--leaf:#eaf7f5;--sun:#f5b324;
  position:relative;display:grid;grid-template-columns:1.5fr 1fr;width:100%;min-height:100vh;min-height:100dvh;background:var(--bg);color:var(--ink);transition:background-color .4s,color .4s}
html.dark .lg{--bg:#0e1319;--ink:#e6ebf1;--soft:#8a97a8;--line:#2e3846;--art:#b7c2cf;--brand:#4fc7b8;--leaf:rgba(79,199,184,.14);--sun:#f5b324}

.lg-left{display:flex;flex-direction:column;min-width:0;padding:32px 56px 36px}
.lg-top{display:flex;justify-content:space-between;align-items:center;gap:16px;font-size:13px;color:var(--soft);border-bottom:1px solid var(--line);padding-bottom:14px}
.lg-brand{color:var(--ink);font-weight:600}
.lg-hl{margin:40px 0 0;font-weight:600;font-size:clamp(44px,5vw,80px);line-height:1.02;letter-spacing:-.035em;color:var(--ink);animation:lg-up .5s ease-out both}
.lg-hl span{color:var(--brand)}
.lg-ill{display:block;width:100%;max-width:max(440px,min(760px,calc((100vh - 370px) * 2)));margin-top:auto;overflow:visible;animation:lg-fade .7s .1s ease-out both}
.lg-art path{fill:none;stroke:var(--art);stroke-width:1.2;stroke-linecap:round;stroke-linejoin:round}
.lg-art .lg-cell{stroke:var(--bg);stroke-width:1}
.lg-art .lg-pv{fill:var(--art)}
.lg-art .lg-leaf{fill:var(--leaf);stroke:var(--art);stroke-width:.8}
.lg-art text{font:500 10px var(--font-geist-sans),Arial,sans-serif;fill:var(--soft);text-anchor:middle}
.lg-tree{transform:scale(var(--ts,1));animation:lg-sway 9s ease-in-out infinite alternate}
.lg-sun{transition:transform 1s ease,opacity .5s}
.lg-sun-glow{animation:lg-glow 4s ease-in-out infinite alternate}
.lg-sun-rays{fill:#ffb224;opacity:.8;animation:lg-spin 90s linear infinite}
.lg-moon-dark{fill:var(--art);opacity:.14}.lg-moon-craters{fill:#8996ab;opacity:.28}
.lg-moon,.lg-stars{opacity:0;transition:opacity .5s}
.lg-stars circle{fill:var(--art)}
html.dark .lg-sun{opacity:0}
html.dark .lg-moon{opacity:1}
html.dark .lg-stars{opacity:.8}
html.dark .lg-stars circle{animation:lg-twinkle 3.5s ease-in-out infinite}
.lg-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:16px;border-top:1px solid var(--line);padding-top:16px;margin-top:12px}
.lg-facts b{display:block;font-size:15px;font-weight:600;color:var(--ink)}
.lg-facts span{display:block;margin-top:2px;font-size:12px;color:var(--soft)}

.lg-right{display:flex;align-items:center;justify-content:center;padding:40px 24px;border-left:1px solid var(--line)}
.lg-form{animation:lg-up .5s .08s ease-out both}

/* Invisible card around the form; only the teal glow shows, while the mouse is over the login section. */
.lg-card{--glow:#2fa89a;--shade:rgba(47,168,154,.38);--wash:rgba(47,168,154,.07);--mx:50%;--my:0px;--dx:0;--dy:0;
  position:relative;isolation:isolate;display:flex;justify-content:center;width:100%;max-width:448px;padding:32px;border-radius:24px}
html.dark .lg-card{--glow:#4fc7b8;--shade:rgba(79,199,184,.32);--wash:rgba(79,199,184,.08)}
.lg-card::before,.lg-card::after{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:0;transition:opacity .35s ease}
.lg-card::before{padding:1.5px;background:radial-gradient(300px circle at var(--mx) var(--my),var(--glow),transparent 70%);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}
.lg-card::after{z-index:-1;background:radial-gradient(260px circle at var(--mx) var(--my),var(--wash),transparent 70%);
  box-shadow:calc(var(--dx) * 22px) calc(var(--dy) * 22px) 56px -10px var(--shade);transition:opacity .35s ease,box-shadow .15s ease-out}
@media (hover:hover) and (pointer:fine){.lg-right:hover .lg-card::before,.lg-right:hover .lg-card::after{opacity:1}}

@keyframes lg-up{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@keyframes lg-fade{from{opacity:0}to{opacity:1}}
@keyframes lg-sway{from{transform:rotate(-.8deg) scale(var(--ts,1))}to{transform:rotate(.8deg) scale(var(--ts,1))}}
@keyframes lg-glow{from{opacity:.65}to{opacity:1}}
@keyframes lg-spin{to{transform:rotate(360deg)}}
@keyframes lg-twinkle{0%,100%{opacity:.35}50%{opacity:1}}

@media (max-width:1200px){
  .lg{grid-template-columns:1.35fr 1fr}
}
/* Phone / small tablet: one screen. The sun path and trees are the background, the form floats over them on frosted glass. */
@media (max-width:900px){
  .lg{display:flex;flex-direction:column;overflow:hidden}
  .lg-left{flex:none;padding:60px 24px 0}
  .lg-top,.lg-facts{display:none}
  .lg-hl{margin:0;font-size:34px;text-align:center}
  .lg-ill{position:absolute;z-index:0;left:50%;bottom:max(12px,5vh);translate:-50% 0;width:min(108%,680px);max-width:none;margin:0}
  .lg-ill .lg-tree{--ts:1.55}
  .lg-card{display:contents}
  .lg .lg-right.bg-white{position:relative;z-index:1;flex:1;align-items:center;padding:20px 16px 124px;border:0;background:transparent}
  .lg-form > div:first-child{margin-left:0}
  .lg-form > div:first-child img{height:44px}
  .lg-form > div:nth-child(2){display:none}
  .lg-form h1{margin-top:14px}
  .lg-form form{margin-top:16px}
  .lg-form form > * + *{margin-top:12px}
  .lg-form > p:last-child{margin-top:14px}
  .lg-form{padding:18px 18px 16px;border-radius:22px;border:1px solid rgba(255,255,255,.75);background:rgba(255,255,255,.46);-webkit-backdrop-filter:blur(7px) saturate(1.4);backdrop-filter:blur(7px) saturate(1.4);box-shadow:0 20px 48px -20px rgba(27,36,48,.35)}
  html.dark .lg-form{border-color:rgba(255,255,255,.1);background:rgba(22,28,36,.5);box-shadow:0 20px 48px -20px rgba(0,0,0,.7)}
}
@media (prefers-reduced-motion:reduce){.lg *,.lg *::before,.lg *::after{animation:none!important;transition:none!important}}
`;
