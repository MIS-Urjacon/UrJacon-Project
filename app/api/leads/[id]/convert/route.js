import { NextResponse } from "next/server";
import { readCases, saveCase } from "@/lib/store";
import { readTatConfig } from "@/lib/tatConfig";
import { buildCaseRecord } from "@/lib/caseRecord";
import { getLead, saveLead } from "@/lib/leads";
import { requireLeadWriter } from "@/lib/session";
import { canSee } from "@/lib/assign";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { useDb } from "@/lib/pg";
import { sqlConvertLead } from "@/lib/sql";

export async function POST(_request, { params }) {
  const guard = await requireLeadWriter();
  if (guard.error) return guard.error;
  const { id } = await params;
  const defaults = await readAssigneeDefaults();
  const updatedBy = guard.user.name ?? "Unknown";
  const tat = await readTatConfig(); // Settings > TAT
  const prepare = (lead, cases) => {
    if (!lead || !canSee(guard.user, lead, defaults)) return { error: "Lead not found", status: 404 };
    if (lead.status === "converted") return { error: "This lead is already converted", status: 409 };
    if (lead.leadStage !== "documentsReady") return { error: "Complete the handover packet before Document Receive", status: 400 };
    if (!lead.state || !lead.email) return { error: "State and Email are required in the handover packet", status: 400 };
    if (lead.source === "Agent" && !(Number(lead.commission) > 0)) {
      return { error: "Agent Commission is required for an agent case", status: 400 };
    }
    return { ...buildCaseRecord(cases, lead, { leadId: lead.id, tat }), updatedBy };
  };
  let result;
  if (useDb) {
    try {
      result = await sqlConvertLead(id, prepare);
    } catch (error) {
      if (error.code === "23505" && error.constraint_name === "cases_bp_sc_number_key") {
        return NextResponse.json({ error: "This BP SC Number already exists" }, { status: 409 });
      }
      if (error.code === "23505" && error.constraint_name === "cases_lead_id_key") {
        return NextResponse.json({ error: "This lead already has a case" }, { status: 409 });
      }
      // Always answer with JSON, so the Call Tracker popup can show the reason instead of waiting forever.
      console.error("Lead conversion failed:", error);
      const reason = error.constraint_name || error.code || "";
      return NextResponse.json({ error: `Could not create the case${reason ? ` (${reason})` : ""}. Please try again.` }, { status: 500 });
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
  if (result.error) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.json({ lead: result.lead, case: result.record }, { status: 201 });
}

// payment mode is chosen at Document Receive
