"use client";
import { useState } from "react";
import LoginMisTab from "@/components/steps/LoginMisTab";
import SavedMisTable from "@/components/steps/SavedMisTable";
import * as T from "@/components/tableStyles";

// Upload MIS: its own page (below the Dashboard in the sidebar), two tabs: Upload (template, file, check) and Saved MIS
// (every saved row). Access follows the Login PMSG page (see canAccessPage in lib/access.js).
export default function UploadMisPage() {
  const [tab, setTab] = useState("upload");
  const [refresh, setRefresh] = useState(0); // changes after an upload so the Saved MIS list is read again
  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <div>
        <h1 className={T.PAGE_TITLE}>Upload MIS</h1>
        <p className={T.PAGE_SUB}>Upload the portal MIS; matching portal approval, subsidy redeem and subsidy disbursal stages update automatically.</p>
      </div>
      <section className={T.CARD}>
        <div className={T.TABS}>
          {[["upload", "Upload MIS"], ["saved", "Saved MIS"]].map(([key, label]) => (
            <button key={key} type="button" onClick={() => setTab(key)} className={T.tabClass(tab === key)}>{label}</button>
          ))}
        </div>
        {tab === "upload" ? <LoginMisTab onUploaded={() => setRefresh((n) => n + 1)} /> : <SavedMisTable refresh={refresh} />}
      </section>
    </div>
  );
}
