import { ownershipRequired } from "@/lib/leadConstants";

// The Lead handover details every lead needs before it becomes a case at Document Receive (Lead Tracker "Document given"
// and the Document Receive "Direct Document" button). Returns an error message or "" when the lead is ready.
export function handoverError(lead) {
  if (!lead.state) return "State is required in the handover packet";
  const digits = { Odisha: 12, Chhattisgarh: 10 }[lead.state];
  const bp = String(lead.bpScNumber ?? "").replace(/\s+/g, "");
  if (!bp) return "BP SC Number is required in the handover details";
  if (digits && !new RegExp("^[0-9]{" + digits + "}$").test(bp)) return `BP SC Number must be ${digits} digits for ${lead.state}`;
  for (const [key, label] of [["branch", "Branch"], ["dealer", "Dealer"], ["liaisoning", "Liaisoning"], ["route", "Route"]]) {
    if (!String(lead[key] ?? "").trim()) return `${label} is required in the handover details`;
  }
  if (ownershipRequired(lead.branch) && !(lead.ownershipDocument ?? []).length) return `Ownership Document is required for branch ${lead.branch}`;
  if (lead.source === "Agent" && !(Number(lead.commission) > 0)) return "Agent Commission is required for an agent case";
  return "";
}
