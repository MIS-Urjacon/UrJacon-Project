import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { canAccessPage } from "@/lib/access";
import { useDb } from "@/lib/pg";
import { readTableQuery } from "@/lib/tablePagination";
import { customerDocumentsOf, listCustomerDocuments } from "@/lib/customerDocuments";

// Customer Documents page (sidebar > Information). Read-only.
//   GET ?q=&page=&pageSize=  -> { rows: [{ id, customerName, bpScNumber, mobile, village, stage, stageLabel, documentCount }], total, page, pages, pageSize }
//   GET ?case=<case id>       -> the same fields + documents: [{ label, name, url }] (only files that were uploaded)
// Needs the page's access (Settings > Users > Page access; admin always) and the database.
export async function GET(request) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  if (!canAccessPage(user, "customer-documents")) return NextResponse.json({ error: "No access to Customer Documents" }, { status: 403 });
  if (!useDb) return NextResponse.json({ error: "Customer Documents needs the database (set APP_DATABASE_URL in .env)" }, { status: 503 });
  const { params, page, pageSize, query } = readTableQuery(request);
  const caseId = params.get("case");
  if (caseId) {
    const found = await customerDocumentsOf(caseId.slice(0, 40));
    return found ? NextResponse.json(found) : NextResponse.json({ error: "Case not found" }, { status: 404 });
  }
  return NextResponse.json(await listCustomerDocuments({ q: query.slice(0, 80), page, pageSize }));
}
