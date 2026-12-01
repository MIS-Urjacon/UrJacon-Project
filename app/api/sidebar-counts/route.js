import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { readAssigneeDefaults } from "@/lib/defaultAssignees";
import { readUsers } from "@/lib/users";
import { useDb } from "@/lib/pg";
import { queryPendingCounts } from "@/lib/pipelineQueries";

// Numbers shown next to the sidebar pages: records waiting in each page's Pending tab for the signed-in user.
// Database mode only (the JSON dev mode shows no numbers).
export async function GET() {
  const me = await getSession();
  if (!me) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!useDb) return NextResponse.json({});
  const defaults = await readAssigneeDefaults(await readUsers());
  return NextResponse.json(await queryPendingCounts(me, defaults));
}
