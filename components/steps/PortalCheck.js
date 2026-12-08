"use client";
import { useEffect, useState } from "react";
import { Pill } from "@/components/ui";

// Update popups: is this case in the portal (a row of the saved MIS, Upload MIS page) and at which portal step. It only
// shows the check; nothing is blocked. Shown above the form of every step page.
export default function PortalCheck({ row }) {
  const bp = String(row?.bpScNumber ?? "").replace(/\s+/g, "");
  const [info, setInfo] = useState(null); // null = loading
  useEffect(() => {
    if (!bp) return undefined;
    const controller = new AbortController();
    fetch(`/api/login-mis?bp=${encodeURIComponent(bp)}`, { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setInfo(data ?? { available: false }))
      .catch((error) => { if (error.name !== "AbortError") setInfo({ available: false }); });
    return () => controller.abort();
  }, [bp]);

  if (!bp || !info || info.available === false) return null; // no number, still loading, or no MIS uploaded yet
  const when = info.updatedAt ? new Date(info.updatedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "";
  return (
    <div className="mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Portal</span>
      {info.found
        ? <><Pill color="green">In portal</Pill><span className="font-semibold text-slate-800">{info.status || "No status in the MIS"}</span>{when && <span className="text-xs text-slate-400">MIS of {when}</span>}</>
        : <><Pill color="red">Not in portal</Pill><span className="text-xs text-slate-500">This BP SC Number is not in the uploaded MIS.</span></>}
    </div>
  );
}
