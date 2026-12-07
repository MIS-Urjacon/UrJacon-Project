// Assignment log: one row per assignee every time work is assigned (and one "removed" row when an
// assignment is taken back). It is the history behind the Assign Work page and the bell:
// a row addressed to me with no `seenAt` is a new assignment I have not read yet.
// Storage: table assign_work (prisma/schema.prisma) or data/assignments.json in dev.
//
// Delivery of the message is in-app (the bell). `logAssignments` is also the one place to send a
// WhatsApp / SMS to the assignee when that integration is connected.
import { randomUUID } from "crypto";
import { readList, saveListItem } from "@/lib/db";
import { useDb } from "@/lib/pg";
import { sqlCountActiveAssignments, sqlLogAssignments, sqlReadVisibleAssignments, sqlReadMineAssignments, sqlMarkAssignmentsSeen } from "@/lib/sql";
import { canAssign } from "@/lib/assign";
import { readCases } from "@/lib/store";
import { readLeads } from "@/lib/leads";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";

// A missing table (database not migrated yet) only disables the log; assigning work itself keeps working.
const tableMissing = (error) => /does not exist|42P01/i.test(`${error?.code ?? ""} ${error?.message ?? ""}`);

// kind: "temporary" (Assign button: until the work moves on) | "permanent" (Settings > Assignees: a page's default assignees).
// entries: { recordType, recordId, customerName, bpScNumber, page, pageLabel, action: "assigned" | "removed",
//            assignedToId, assignedToName, assignedById, assignedByName, assignedOn, assignedAt }
export async function logAssignments(entries) {
  if (!entries.length) return { ok: true };
  const rows = entries.map((e) => ({
    ...e,
    id: `AS-${randomUUID()}`,
    kind: e.kind ?? "temporary",
    // Work assigned to myself needs no notification.
    seenAt: e.action !== "assigned" || e.assignedToId === e.assignedById ? e.assignedAt : "",
  }));
  try {
    if (useDb) await sqlLogAssignments(rows);
    else {
      for (const row of rows) await saveListItem("assignments", row);
    }
    return { ok: true };
  } catch (error) {
    console.error("assignment log not saved:", error?.message ?? error);
    return { ok: false, missing: tableMissing(error) };
  }
}

export async function countActiveAssignments(user, defaults) {
  if (!useDb) {
    const result = await readVisibleAssignments(user);
    return result.rows.filter((row) => row.status === "Active").length;
  }
  try {
    return await sqlCountActiveAssignments(user.id, canAssign(user), defaults);
  } catch (error) {
    if (!tableMissing(error)) console.error("assignment count not read:", error?.message ?? error);
    return null;
  }
}

export async function readVisibleAssignments(user) {
  const all = canAssign(user);
  if (useDb) {
    try {
      const rows = await sqlReadVisibleAssignments(user.id, all, await readAssigneeDefaults());
      const unseen = rows.filter((row) => row.assignedToId === user.id && row.action === "assigned" && !row.seenAt).length;
      return { available: true, unseen, all, rows };
    } catch (error) {
      if (!tableMissing(error)) console.error("assignment log not read:", error?.message ?? error);
      return { rows: [], unseen: 0, all, available: false };
    }
  }
  const rows = [...((await readList("assignments")) ?? [])].sort((a, b) => String(b.assignedAt).localeCompare(String(a.assignedAt)));
  const forMe = rows.filter((row) => row.assignedToId === user.id && row.action === "assigned");
  const visible = all ? rows : forMe;
  const unseen = forMe.filter((row) => !row.seenAt).length;
  const needsRecords = visible.some((row) => row.kind !== "permanent" && row.action !== "removed");
  const needsDefaults = visible.some((row) => row.kind === "permanent" && row.action !== "removed");
  const [leads, cases, defaults] = await Promise.all([
    needsRecords ? readLeads() : [],
    needsRecords ? readCases() : [],
    needsDefaults ? readAssigneeDefaults() : {},
  ]);
  const records = new Map([...leads, ...cases].map((record) => [record.id, record]));
  // Newest permanent entry wins for each page and assignee.
  const latest = new Map();
  for (const row of rows) {
    const key = `${row.page}|${row.assignedToId}`;
    if (row.kind === "permanent" && !latest.has(key)) latest.set(key, row.id);
  }
  const withStatus = visible.map((row) => {
    if (row.action === "removed") return { ...row, status: "Removed" };
    if (row.kind === "permanent") {
      const current = latest.get(`${row.page}|${row.assignedToId}`) === row.id && (defaults[row.page] ?? []).includes(row.assignedToId);
      return { ...row, status: current ? "Active" : "Closed" };
    }
    const record = records.get(row.recordId);
    const stamp = row.page === "site-survey" ? record?.surveyAssignedAt : record?.assignedAt;
    return { ...row, status: stamp && stamp === row.assignedAt ? "Active" : "Closed" };
  });
  return { available: true, unseen, all, rows: withStatus };
}

// The top-bar bell only needs this user's newest eight rows and their unread count.
// In database mode this deliberately does not read the complete assignment table.
export async function readMineAssignments(userId) {
  try {
    if (useDb) return { ...(await sqlReadMineAssignments(userId)), available: true };
    const list = [...((await readList("assignments")) ?? [])]
      .filter((row) => row.assignedToId === userId && row.action === "assigned")
      .sort((a, b) => String(b.assignedAt).localeCompare(String(a.assignedAt)));
    return { rows: list.slice(0, 8), unseen: list.filter((row) => !row.seenAt).length, available: true };
  } catch (error) {
    if (!tableMissing(error)) console.error("assignment notifications not read:", error?.message ?? error);
    return { rows: [], unseen: 0, available: false };
  }
}

// The user has opened the bell: their new assignments count as read.
export async function markAssignmentsSeen(userId) {
  const now = new Date().toISOString();
  try {
    if (useDb) return await sqlMarkAssignmentsSeen(userId, now);
    const list = (await readList("assignments")) ?? [];
    for (const row of list) if (row.assignedToId === userId && !row.seenAt) await saveListItem("assignments", { ...row, seenAt: now });
  } catch (error) {
    console.error("assignment log not updated:", error?.message ?? error);
  }
}
