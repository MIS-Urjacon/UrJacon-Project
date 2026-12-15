import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { readTableQuery } from "@/lib/tablePagination";
import { listMonitoring, readingsOf, saveReading } from "@/lib/monitoring";

// Monitoring (commissioned cases with Wi-Fi available). Needs the page's access and the database.
//   GET ?q=&page=&pageSize=&attention=1 -> { rows, total, page, pages, pageSize }
//   GET ?case=<id>                     -> { readings: [...] } (latest 90 days)
//   POST { caseId, date, generationKwh, status, remark } -> saves (or corrects) that day's reading
async function guard() {
  const user = await getSession();
  if (!user) return { res: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  if (!canAccessPage(user, "monitoring")) return { res: NextResponse.json({ error: "No access to Monitoring" }, { status: 403 }) };
  if (!useDb) return { res: NextResponse.json({ error: "Monitoring needs the database (set APP_DATABASE_URL in .env)" }, { status: 503 }) };
  return { user };
}

export async function GET(request) {
  const { user, res } = await guard();
  if (!user) return res;
  const { params, page, pageSize, query } = readTableQuery(request);
  const caseId = params.get("case");
  if (caseId) {
    const readings = await readingsOf(caseId.slice(0, 40));
    return readings ? NextResponse.json({ readings }) : NextResponse.json({ error: "This case is not in Monitoring" }, { status: 404 });
  }
  return NextResponse.json(await listMonitoring({ q: query.slice(0, 80), page, pageSize, attention: params.get("attention") === "1" }));
}

export async function POST(request) {
  const { user, res } = await guard();
  if (!user) return res;
  const body = await request.json().catch(() => ({}));
  const caseId = String(body.caseId ?? "").slice(0, 40);
  if (!caseId) return NextResponse.json({ error: "Case is required" }, { status: 400 });
  const result = await saveReading(caseId, body, user);
  return result.error ? NextResponse.json({ error: result.error }, { status: 400 }) : NextResponse.json(result);
}
