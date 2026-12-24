import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { useDb, tx } from "@/lib/pg";
import { getCase } from "@/lib/store";
import { pageTable, sqlSaveCase } from "@/lib/sql";
import { findCase, reportRevert, updateRevert } from "@/lib/issueTracker";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readTatConfig } from "@/lib/tatConfig";
import { LOST_STAGE, STAGE_LABEL } from "@/lib/workflow";
import { unreject } from "@/lib/lostDeals";
import { issueScope } from "@/lib/issueAccess";
import { applyRevert, canRevert, revertBlock, revertTargets } from "@/lib/revert";

// Issues & Problems > Report issue > Issue Type "Revert" (see lib/revert.js).
//   GET  ?bp=<BP SC Number>  -> { found, caseId, customerName, stage, stageLabel, canRevert, block, targets: [{ step, label, doneAt }] }
//   POST { bpScNumber, toStep, reason } -> the case goes back to `toStep` at once (the data of the pages from there on is deleted).
const NEED_DB = { error: "Revert needs the database (set the database variables in .env)" };
const label = (key) => STAGE_LABEL[key] ?? key;

const LOST_DENIED = "Only admin, management and the Issues & Problems default assignee can bring a deal back from Lost Deals";

// A case in Lost Deals is reverted as if it stood on the page it was rejected from: it leaves Lost Deals and goes to an earlier page.
function asRejectedFrom(row) {
  const from = row.lostDeal?.fromStage;
  return row.stage === LOST_STAGE && from && from !== LOST_STAGE && STAGE_LABEL[from] ? { ...row, stage: from } : null;
}

async function caseOf(bp) {
  const found = await findCase(String(bp ?? "").trim().replace(/\.0$/, ""));
  return found?.caseId ? getCase(found.caseId) : null;
}

export async function GET(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json(NEED_DB, { status: 503 });
  const row = await caseOf(request.nextUrl.searchParams.get("bp"));
  if (!row) return NextResponse.json({ found: false });
  const lost = row.stage === LOST_STAGE;
  const view = asRejectedFrom(row) ?? row;
  const allowed = lost ? (await issueScope(me)).canAssign : canRevert(me, row, await readAssigneeDefaults());
  const block = revertBlock(view);
  return NextResponse.json({
    found: true, caseId: row.id, customerName: row.customerName, stage: row.stage, stageLabel: label(row.stage),
    canRevert: allowed && !block,
    block: block || (allowed ? "" : lost ? LOST_DENIED : "Only admin, management, this page's default assignee or the person it is assigned to can revert this case"),
    lost, lostFromLabel: lost ? label(row.lostDeal?.fromStage) : "",
    targets: block ? [] : revertTargets(view),
  });
}

export async function POST(request) {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json(NEED_DB, { status: 503 });
  const body = await request.json().catch(() => ({}));
  const reason = String(body.reason ?? "").trim().slice(0, 1000);
  const row = await caseOf(body.bpScNumber);
  if (!row) return NextResponse.json({ error: "No case found for this BP SC Number" }, { status: 404 });
  const lost = row.stage === LOST_STAGE;
  const view = asRejectedFrom(row) ?? row;
  const block = revertBlock(view);
  if (block) return NextResponse.json({ error: block }, { status: 409 });
  if (lost && !(await issueScope(me)).canAssign) return NextResponse.json({ error: LOST_DENIED }, { status: 403 });
  if (!lost && !canRevert(me, row, await readAssigneeDefaults())) {
    return NextResponse.json({ error: "Only admin, management, this page's default assignee or the person it is assigned to can revert this case" }, { status: 403 });
  }
  const toStep = String(body.toStep ?? "");
  if (!revertTargets(view).some((t) => t.step === toStep)) return NextResponse.json({ error: "Select a page before the case's current page" }, { status: 400 });
  if (!reason) return NextResponse.json({ error: "Write the reason for the revert" }, { status: 400 });

  const now = new Date().toISOString();
  const earlier = row.revert?.open ? row.revert : null; // reverted again before it got back: the same Revert row is kept
  if (lost) unreject(row, me, now);
  const { from, origin, removed } = applyRevert(row, toStep, now, await readTatConfig(), me, reason);
  try {
    await tx(async (sql) => {
      const to = { key: toStep, label: label(toStep) };
      if (earlier?.issueId) {
        await updateRevert(earlier.issueId, { to, reason, user: me }, sql);
        row.revert.issueId = earlier.issueId;
      } else {
        const issue = await reportRevert({ row, from: { key: origin, label: label(origin) }, to, reason, user: me }, sql);
        row.revert.issueId = issue.id;
      }
      // Hard delete: the rows of those pages (each page's own table holds its visits, fields and file links), then the case itself.
      for (const key of removed) {
        const table = pageTable(key);
        if (table) await sql`delete from ${sql(table)} where case_id = ${row.id}`;
      }
      await sqlSaveCase(row, sql);
    });
  } catch (error) {
    console.error("Revert failed:", error);
    return NextResponse.json({ error: "Could not revert the case. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true, caseId: row.id, from: label(from), to: label(toStep), message: `Case ${row.id} reverted from ${label(from)} to ${label(toStep)}.` }, { status: 201 });
}
