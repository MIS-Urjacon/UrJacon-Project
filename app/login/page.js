"use client";
import { useState } from "react";
import { Eye, EyeOff, LogIn, Lock, User } from "lucide-react";
import { Button } from "@/components/ui";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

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

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-background px-4">
      <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-brand/10" />
      <div className="pointer-events-none absolute -bottom-40 -right-24 h-[28rem] w-[28rem] rounded-full bg-brand/10" />

      <div className="anim-pop relative w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-[0_24px_64px_-24px_rgba(15,23,42,0.25)]">
        {/* The logo has its own white background: a white plate keeps it clean in dark mode too. */}
        <div className="inline-block rounded-lg" style={{ background: "#fff" }}>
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
                className="field !pl-9"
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
                className="field !px-9"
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
            <div className="rounded-lg bg-rose-50 px-4 py-2.5 text-sm font-medium text-rose-700">{error}</div>
          )}

          <Button type="submit" disabled={busy} className="w-full">
            <LogIn size={16} /> {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>
      </div>
    </div>
  );
}
