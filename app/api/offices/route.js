import { NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/session";
import { cleanOffice, readOffices, removeOffice, saveOffice } from "@/lib/offices";

// Office master. Anyone signed in reads it (Call Tracker dropdown); only the admin changes it.
export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  return NextResponse.json(await readOffices());
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { office, error } = cleanOffice(await request.json().catch(() => ({})));
  if (error) return NextResponse.json({ error }, { status: 400 });
  await saveOffice(office);
  return NextResponse.json(await readOffices());
}

export async function DELETE(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const code = new URL(request.url).searchParams.get("code") ?? "";
  if (!code) return NextResponse.json({ error: "Office Code is required" }, { status: 400 });
  await removeOffice(code);
  return NextResponse.json(await readOffices());
}
