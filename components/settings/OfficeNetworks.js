"use client";
import { useEffect, useState } from "react";
import { Wifi, X } from "lucide-react";

// The office networks used by "Login only from office Wi-Fi" users.
export default function OfficeNetworks({ restricted }) {
  const [data, setData] = useState(null); // { networks, yourIp }
  const [ip, setIp] = useState("");
  const [label, setLabel] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(url, options) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { cache: "no-store", ...options });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setError(body.error || "Could not save the office network"); return false; }
      setData(body);
      return true;
    } catch {
      setError("Could not connect to the server");
      return false;
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    fetch("/api/office-networks", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => (body ? setData(body) : setError("Could not load the office networks")))
      .catch(() => setError("Could not connect to the server"));
  }, []);

  async function add(value) {
    const ok = await call("/api/office-networks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ip: value, label }),
    });
    if (ok) { setIp(""); setLabel(""); }
  }

  const networks = data?.networks ?? [];
  const current = data?.yourIp;

  return (
    <div className="mx-6 mb-4 rounded-xl border border-slate-200 p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><Wifi size={15} /> Office Wi-Fi</div>
      <p className="mt-1 text-xs text-slate-500">
        Users ticked &quot;Login only from office Wi-Fi&quot; can use the system only from these networks. Admin is never restricted.
      </p>
      {data && !networks.length && (
        <p className={`mt-2 text-xs font-medium ${restricted ? "text-rose-600" : "text-slate-400"}`}>
          No office network added, so the restriction is not active.
        </p>
      )}
      {!!networks.length && (
        <ul className="mt-3 flex flex-wrap gap-2">
          {networks.map((n) => (
            <li key={n.id} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm">
              <span className="font-mono text-slate-800">{n.ip}</span>
              {n.label && <span className="text-slate-500">{n.label}</span>}
              <button type="button" aria-label={`Remove ${n.ip}`} disabled={busy} className="text-slate-400 hover:text-rose-600"
                onClick={() => confirm(`Remove ${n.ip}? Office-only users can no longer use this network.`) && call(`/api/office-networks?id=${n.id}`, { method: "DELETE" })}>
                <X size={14} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <form className="mt-3 flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); add(ip); }}>
        <input className="field !w-56" value={ip} placeholder="Public IP, e.g. 103.21.58.14" aria-label="Office public IP" onChange={(e) => setIp(e.target.value)} />
        <input className="field !w-44" value={label} maxLength={60} placeholder="Name, e.g. Head office" aria-label="Office name" onChange={(e) => setLabel(e.target.value)} />
        <button type="submit" disabled={busy || !ip.trim()} className="inline-flex h-10 items-center rounded-lg bg-brand-dark px-4 text-sm font-medium text-white hover:bg-[#186e64] disabled:opacity-60">Add</button>
        {current && !networks.some((n) => n.ip === current) && (
          <button type="button" disabled={busy} className="text-xs font-semibold text-brand-dark hover:underline" onClick={() => add(current)}>
            Add my current network ({current})
          </button>
        )}
      </form>
      {error && <div className="mt-2 text-sm text-rose-600">{error}</div>}
    </div>
  );
}
