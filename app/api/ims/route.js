import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage, hasFullDataAccess } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { readTableQuery } from "@/lib/tablePagination";
import { cancelEntry, imsSummary, itemHistory, itemOptions, listIms, removeItem, saveEntries, saveItem, saveMatch } from "@/lib/ims";

// IMS (stock). Needs the page's access and the database.
//   GET ?tab=stock|entries|dispatched|match&q=&page=&pageSize=&category=&state= -> { rows, total, page, pages, pageSize } (one page)
//   GET ?summary=1  -> the numbers on top and the signed-in user      GET ?options=1 -> { items } for the dropdowns
//   GET ?item=<id>  -> { history }
//   POST { action: "item" | "remove-item" | "entries" | "cancel" | "match", ... }
async function guard() {
  const user = await getSession();
  if (!user) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canAccessPage(user, "ims")) return { res: NextResponse.json({ error: "No access to IMS" }, { status: 403 }) };
  if (!useDb) return { res: NextResponse.json({ error: "IMS needs the database (set APP_DATABASE_URL in .env)" }, { status: 503 }) };
  return { user };
}

const failed = (e) => {
  console.error("IMS failed:", e);
  return NextResponse.json({ error: e?.code === "42P01" ? "The IMS tables are not in the database yet. Run the migration." : "Something went wrong. Please try again." }, { status: 500 });
};

export async function GET(request) {
  const { user, res } = await guard();
  if (!user) return res;
  const { params, page, pageSize, query } = readTableQuery(request);
  try {
    if (params.get("item")) return NextResponse.json(await itemHistory(Number(params.get("item")) || 0));
    if (params.get("summary")) return NextResponse.json({ ...(await imsSummary()), me: { name: user.name, full: hasFullDataAccess(user) } });
    if (params.get("options")) return NextResponse.json({ items: await itemOptions() });
    return NextResponse.json(await listIms({ tab: params.get("tab") || "stock", q: query.slice(0, 80), page, pageSize, category: params.get("category") || "", state: params.get("state") || "" }));
  } catch (e) {
    return failed(e);
  }
}

export async function POST(request) {
  const { user, res } = await guard();
  if (!user) return res;
  const body = (await request.json().catch(() => null)) ?? {};
  const actions = {
    item: () => saveItem(body, user),
    "remove-item": () => removeItem(Number(body.id) || 0),
    entries: () => saveEntries(body, user),
    cancel: () => cancelEntry(Number(body.id) || 0, user, hasFullDataAccess(user)),
    match: () => saveMatch(body, user),
  };
  if (!Object.hasOwn(actions, String(body.action))) return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  try {
    const result = await actions[body.action]();
    return NextResponse.json(result, { status: result.error ? 400 : 200 });
  } catch (e) {
    return failed(e);
  }
}
