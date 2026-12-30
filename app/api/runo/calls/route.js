import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { readTableQuery } from "@/lib/tablePagination";
import { listRunoCalls, numberHistory } from "@/lib/runoCalls";

// The Runo page. Needs the page's access and the database.
//   GET ?view=numbers|calls&period=today|7d|30d|month|all&person=&status=&q=&page=&pageSize= -> one page + summary and people
//   GET ?number=<last 10 digits> -> every call with that number
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canAccessPage(user, "runo")) return NextResponse.json({ error: "No access to Runo calls" }, { status: 403 });
  if (!useDb) return NextResponse.json({ error: "Runo calls need the database." }, { status: 501 });
  const { params, page, pageSize, query } = readTableQuery(request);
  try {
    const number = params.get("number");
    if (number) return NextResponse.json(await numberHistory(user, number.slice(0, 100)));
    return NextResponse.json(await listRunoCalls(user, {
      view: params.get("view") === "calls" ? "calls" : "numbers", period: params.get("period") || "all",
      person: (params.get("person") || "").slice(0, 100), status: params.get("status") || "", q: query.slice(0, 80), page, pageSize,
    }));
  } catch (error) {
    console.error("runo calls failed:", error);
    return NextResponse.json({ error: "Could not load the calls. Please try again." }, { status: 500 });
  }
}
