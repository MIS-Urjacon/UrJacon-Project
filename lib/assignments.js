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
import { sqlLogAssignments, sqlReadAssignments, sqlReadMineAssignments, sqlMarkAssignmentsSeen } from "@/lib/sql";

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

// Newest first. `available: false` means the table has not been created yet.
export async function readAssignments() {
  try {
    if (useDb) return { rows: await sqlReadAssignments(), available: true };
    const list = (await readList("assignments")) ?? [];
    return { rows: [...list].sort((a, b) => String(b.assignedAt).localeCompare(String(a.assignedAt))), available: true };
  } catch (error) {
    if (!tableMissing(error)) console.error("assignment log not read:", error?.message ?? error);
    return { rows: [], available: false };
  }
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
