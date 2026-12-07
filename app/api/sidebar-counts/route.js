import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { useDb } from "@/lib/pg";
import { queryPendingCounts } from "@/lib/pipelineQueries";
import { countActiveAssignments } from "@/lib/assignments";

// Sidebar badges show pending work and the active assignments visible to the signed-in user.
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const defaults = useDb ? await readAssigneeDefaults() : {};
  const [counts, activeAssignments] = await Promise.all([
    useDb ? queryPendingCounts(me, defaults) : {},
    countActiveAssignments(me, defaults).catch((error) => {
      console.error("assignment count not read:", error?.message ?? error);
      return null;
    }),
  ]);
  if (activeAssignments != null) counts["assign-work"] = activeAssignments;
  return NextResponse.json(counts);
}
