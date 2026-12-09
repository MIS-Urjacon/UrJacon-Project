import { readCases, saveCase } from "@/lib/store";
import { readTatConfig } from "@/lib/tatConfig";
import { buildCaseRecord } from "@/lib/caseRecord";
import { getLead, saveLead } from "@/lib/leads";
import { canSee, hasPageAccess } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { useDb } from "@/lib/pg";
import { sqlConvertLead } from "@/lib/sql";
import { handoverError } from "@/lib/handover";

// Turns a lead at "documentsReady" into its case at Document Receive (used by POST /api/leads/[id]/convert and the
// Document Receive "Direct Document" button). Returns { lead, case } or { error, status }.
// `skipVisibility`: the caller just created the lead itself, so the page-visibility check does not apply.
export async function convertLead(id, user, { skipVisibility = false } = {}) {
  const defaults = await readAssigneeDefaults();
  const updatedBy = user.name ?? "Unknown";
  const tat = await readTatConfig(); // Settings > TAT
  const prepare = (lead, cases) => {
    // The person who just saved the handover (Document given) may confirm it even though that save took back their temporary
    // (Visit By) assignment, otherwise a visit assignee got "Lead not found" right after submitting.
    const justHandedOver = lead?.updatedBy === user.name && hasPageAccess(user, lead);
    if (!lead || (!skipVisibility && !justHandedOver && !canSee(user, lead, defaults))) return { error: "Lead not found", status: 404 };
    if (lead.status === "converted") return { error: "This lead is already converted", status: 409 };
    if (lead.leadStage !== "documentsReady") return { error: "Complete the handover packet before Document Receive", status: 400 };
    // Every field of the Lead handover details is required (checked again here, the client check can be bypassed).
    const problem = handoverError(lead);
    if (problem) return { error: problem, status: 400 };
    return { ...buildCaseRecord(cases, lead, { leadId: lead.id, tat }), updatedBy };
  };
  let result;
  if (useDb) {
    try {
      result = await sqlConvertLead(id, prepare);
    } catch (error) {
      if (error.code === "23505" && error.constraint_name === "cases_bp_sc_number_key") return { error: "This BP SC Number already exists", status: 409 };
      if (error.code === "23505" && error.constraint_name === "cases_lead_id_key") return { error: "This lead already has a case", status: 409 };
      // Always answer with JSON, so the popup can show the reason instead of waiting forever.
      console.error("Lead conversion failed:", error);
      const reason = error.constraint_name || error.code || "";
      return { error: `Could not create the case${reason ? ` (${reason})` : ""}. Please try again.`, status: 500 };
    }
  } else {
    const lead = await getLead(id);
    result = prepare(lead, await readCases());
    if (!result.error) {
      const { record } = result;
      Object.assign(lead, {
        status: "converted", convertedCaseId: record.id, convertedAt: record.timestamp,
        updatedAt: record.timestamp, updatedBy,
      });
      await saveCase(record);
      await saveLead(lead);
      result.lead = lead;
    }
  }
  if (result.error) return { error: result.error, status: result.status };
  return { lead: result.lead, case: result.record };
}
