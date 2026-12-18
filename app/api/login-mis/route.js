import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { cleanMis, countMis, listMis, listMisHistory, MIS_MAX_ROWS, missingRequiredMisFields, portalLookup, portalLookupMany, saveMis } from "@/lib/loginMis";
import { readTableQuery } from "@/lib/tablePagination";

const NEED_DB = { error: "Saving the MIS needs the database (set APP_DATABASE_URL in .env)" };

async function guard() {
  const user = await getSession();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canAccessPage(user, "login-pmsg")) return { error: NextResponse.json({ error: "No access to Login PMSG" }, { status: 403 }) };
  if (!useDb) return { error: NextResponse.json(NEED_DB, { status: 503 }) };
  return { user };
}

// Saved MIS rows, paginated on the server: ?list=1&page=&pageSize=(25|100|500)&q=&group=all|in|out
// -> { rows, total, page, pages, counts: { all, in, out } }. Without ?list: { stored } (how many rows are saved).
export async function GET(request) {
  // ?bp=<BP SC Number>: is this case in the portal (a saved MIS row) and at which portal step. Any signed-in user, for the
  // Update popups of every page; only the status fields are returned.
  const bps = request.nextUrl.searchParams.get("bps");
  if (bps !== null) { // ?bps=a,b,c: the same check for the rows of a History table
    if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    if (!useDb) return NextResponse.json({ available: false, map: {} });
    return NextResponse.json(await portalLookupMany(bps.split(",")));
  }
  const history = request.nextUrl.searchParams.get("history");
  if (history !== null) { // ?history=<BP SC Number>: every status change of that BP SC Number (Upload MIS page access)
    const g = await guard();
    if (g.error) return g.error;
    return NextResponse.json({ rows: await listMisHistory(history) });
  }
  const bp = request.nextUrl.searchParams.get("bp");
  if (bp !== null) {
    if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
    if (!useDb) return NextResponse.json({ available: false, found: false });
    return NextResponse.json(await portalLookup(bp));
  }
  const g = await guard();
  if (g.error) return g.error;
  const { params, page, pageSize, query } = readTableQuery(request);
  if (!params.get("list")) return NextResponse.json({ stored: await countMis() });
  const group = ["in", "out"].includes(params.get("group")) ? params.get("group") : "all";
  return NextResponse.json(await listMis({ q: query.slice(0, 80), group, page, pageSize }));
}

// Save an uploaded MIS file, check it against stored rows, and apply portal/subsidy progress to matching cases.
// Optional date/reference columns are documented in the downloadable template (lib/misFile.js).
export async function POST(request) {
  const g = await guard();
  if (g.error) return g.error;
  const body = await request.json().catch(() => null);
  const input = Array.isArray(body?.rows) ? body.rows : null;
  if (!input || !input.length) return NextResponse.json({ error: "No rows sent" }, { status: 400 });
  if (input.length > MIS_MAX_ROWS) return NextResponse.json({ error: `Send at most ${MIS_MAX_ROWS} rows` }, { status: 400 });

  // The same BP SC twice in one file: the last row wins.
  const byBp = new Map();
  for (const [index, raw] of input.entries()) {
    const row = cleanMis(raw);
    const missing = missingRequiredMisFields(row);
    if (missing.length) {
      return NextResponse.json({ error: `Required MIS values are blank in row ${index + 2}: ${missing.join(", ")}` }, { status: 400 });
    }
    if (row) byBp.set(row.bp, row);
  }
  if (!byBp.size) return NextResponse.json({ error: "No row has a BP SC Number" }, { status: 400 });
  const out = await saveMis([...byBp.values()], { by: g.user?.name ?? "" });
  return NextResponse.json({ ...out, duplicates: input.length - byBp.size });
}
