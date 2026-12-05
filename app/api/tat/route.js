import { NextResponse } from "next/server";
import { getSession, requireAdmin } from "@/lib/session";
import { readTatConfig, writeTatConfig } from "@/lib/tatConfig";
import { STAGE_LABEL } from "@/lib/workflow";

// Settings > TAT. Anyone signed in may read it; only the admin saves it.
export async function GET() {
  if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const config = await readTatConfig();
  return NextResponse.json({ ...config, labels: Object.fromEntries(Object.keys(config.steps).map((key) => [key, STAGE_LABEL[key] ?? key])) });
}

export async function PUT(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  try {
    return NextResponse.json(await writeTatConfig(body));
  } catch (error) {
    const hint = error.code === "42501" ? "The database login may not write these tables (run the pending migrations)." : ["42703", "42P01"].includes(error.code) ? "The TAT migration may not be applied." : "";
    return NextResponse.json({ error: `Could not save the TAT (${error.message}). ${hint}`.trim() }, { status: 500 });
  }
}
