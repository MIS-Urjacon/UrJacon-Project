"use client";
import { useEffect, useState } from "react";

// The Settings > TAT config ({ steps, workingHours }, null until it arrives) and "now" (null on the first render, then
// refreshed every minute), for the Planned / Actual / Delay columns. `now` is set in an effect, never during render.
export function useTat() {
  const [tat, setTat] = useState(null);
  const [now, setNow] = useState(null);
  useEffect(() => {
    let active = true;
    fetch("/api/tat", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then((data) => { if (active && data) setTat({ steps: data.steps, workingHours: data.workingHours }); }).catch(() => {});
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => { active = false; clearInterval(timer); };
  }, []);
  return { tat, now };
}
