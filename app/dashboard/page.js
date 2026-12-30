"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import CallsTab from "@/components/dashboard/CallsTab";
import ChatTab from "@/components/dashboard/ChatTab";
import DealsTab from "@/components/dashboard/DealsTab";
import LeadsTab from "@/components/dashboard/LeadsTab";
import * as T from "@/components/tableStyles";
import { DEFAULT_PERIOD, PERIODS } from "@/lib/dashboardPeriod";
import { canAccessPage, canWriteLeads } from "@/lib/access";
import { useMe } from "@/lib/useMe";

const TABS = [["leads", "Leads"], ["deals", "Deals (Process steps)"], ["runo", "Runo Calls"], ["chatapp", "ChatApp"]];

async function getJson(url) {
  const response = await fetch(url, { cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "Could not load the dashboard. Reload the page.");
  return body;
}

export default function DashboardPage() {
  const [tab, setTab] = useState("leads");
  const [period, setPeriod] = useState(DEFAULT_PERIOD);
  const [data, setData] = useState({}); // { leads, deals, runo }: the last answer of each tab, kept on screen while a new one loads
  const [answered, setTabs] = useState(null); // which tabs the server allows; until it answers, the user's page access says
  const me = useMe();
  const tabs = answered ?? (me ? { leads: canWriteLeads(me), deals: true, runo: canWriteLeads(me), chatapp: canAccessPage(me, "chatapp") } : {});
  const [summary, setSummary] = useState(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const latest = useRef(0); // only the newest request may change the page

  const load = useCallback((wantedTab, wantedPeriod, withSummary) => {
    const ticket = ++latest.current;
    const fresh = () => ticket === latest.current;
    if (withSummary) getJson("/api/dashboard").then(setSummary).catch((e) => fresh() && setError(e.message));
    return getJson(`/api/dashboard/team?tab=${wantedTab}&period=${wantedPeriod}`)
      .then((body) => {
        if (!fresh()) return;
        setData((old) => ({ ...old, [body.tab]: body }));
        setTabs(body.tabs);
        setTab(body.tab); // the server answers with the other tab when this one is not for the user
        setError("");
      })
      .catch((e) => fresh() && setError(e.message))
      .finally(() => fresh() && setBusy(false));
  }, []);

  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get("tab");
    load(["deals", "runo", "chatapp"].includes(asked) ? asked : "leads", DEFAULT_PERIOD, true);
  }, [load]);

  function show(nextTab, nextPeriod) {
    setTab(nextTab);
    setPeriod(nextPeriod);
    setBusy(true);
    window.history.replaceState(null, "", `/dashboard?tab=${nextTab}`);
    load(nextTab, nextPeriod, false);
  }

  const View = tab === "deals" ? DealsTab : tab === "runo" ? CallsTab : tab === "chatapp" ? ChatTab : LeadsTab;
  return (
    <div className="mx-auto max-w-[1400px] overflow-x-clip">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className={T.PAGE_TITLE}>Dashboard</h1>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Period" className="flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-white p-0.5">
            {PERIODS.map((item) => (
              <button key={item.key} type="button" aria-pressed={period === item.key} onClick={() => show(tab, item.key)} className={`h-8 whitespace-nowrap rounded-md px-2 text-[13px] transition-colors sm:px-3 ${period === item.key ? "bg-slate-100 font-medium text-slate-900" : "text-slate-500 hover:text-slate-800"}`}>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div role="tablist" aria-label="Dashboard" className="mt-3 flex gap-6 border-b border-slate-200">
        {TABS.filter(([key]) => tabs[key]).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => tab !== key && show(key, period)} className={T.tabClass(tab === key)}>{label}</button>
        ))}
      </div>

      {error && <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      <div className={`mt-4 transition-opacity sm:mt-5 ${busy && data[tab] ? "opacity-60" : ""}`} aria-busy={busy}>
        {(data[tab] || !error) && <View data={data[tab]} summary={summary} />}
      </div>
    </div>
  );
}
