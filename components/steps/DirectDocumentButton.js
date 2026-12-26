"use client";
import { useState } from "react";
import { FilePlus2 } from "lucide-react";
import Modal from "@/components/Modal";
import { Button } from "@/components/ui";
import LeadForm from "@/components/leads/LeadForm";
import DocumentPacket, { validatePacket } from "@/components/leads/DocumentPacket";

// Document Receive > Direct Document: the customer comes with the documents themselves, so there is no lead yet. One popup
// asks everything the Add lead form asks plus the Lead handover details of Lead Tracker's "Document given", and creates the
// lead already confirmed and its case at Document Receive (POST /api/leads/direct-document).
export default function DirectDocumentButton({ onDone }) {
  const [open, setOpen] = useState(false);
  const [masters, setMasters] = useState({});
  const [packet, setPacket] = useState({ branch: "", dealer: "", liaisoning: "", route: "", ownershipDocument: [] });
  const setField = (key, value) => setPacket((current) => ({ ...current, [key]: value }));

  function show() {
    setPacket({ branch: "", dealer: "", liaisoning: "", route: "", ownershipDocument: [] });
    setOpen(true);
    fetch("/api/masters").then((r) => (r.ok ? r.json() : {})).then(setMasters).catch(() => {});
  }

  async function submit(data) {
    const body = { ...data, ...packet };
    const problem = validatePacket(body);
    if (problem) return problem;
    const response = await fetch("/api/leads/direct-document", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) return result.error ?? `Could not save (server error ${response.status})`;
    setOpen(false);
    onDone?.(`Case ${result.case.id} created for ${result.lead.customerName}. It is now in Document Receive.`);
    return null;
  }

  return (
    <>
      <Button onClick={show}><FilePlus2 size={16} /> Direct Document</Button>
      <Modal open={open} onClose={() => setOpen(false)} title="Direct Document" subtitle="Customer came with the documents: fill the lead and the handover details, the case starts at Document Receive." maxWidth="max-w-5xl">
        {open && (
          <LeadForm
            onSubmit={submit}
            onCancel={() => setOpen(false)}
            submitText="Create case at Document Receive"
            bpRequired
            mapOption
            extra={<DocumentPacket form={packet} setForm={setPacket} set={setField} masters={masters} hideBp />}
          />
        )}
      </Modal>
    </>
  );
}
