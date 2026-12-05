import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { useDb } from "@/lib/pg";
import { queryPendingCounts } from "@/lib/pipelineQueries";
import { readVisibleAssignments } from "@/lib/assignments";

async function pendingCounts(user) {
  if (!useDb) return {};
  const defaults = await readAssigneeDefaults(await readUsers());
  return queryPendingCounts(user, defaults);
}

// Sidebar badges show pending work and the active assignments visible to the signed-in user.
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const [counts, assignments] = await Promise.all([
    pendingCounts(me),
    readVisibleAssignments(me).catch((error) => {
      console.error("assignment count not read:", error?.message ?? error);
      return null;
    }),
  ]);
  if (assignments?.available) {
    counts["assign-work"] = assignments.rows.filter((row) => row.status === "Active").length;
  }
  return NextResponse.json(counts);
}
