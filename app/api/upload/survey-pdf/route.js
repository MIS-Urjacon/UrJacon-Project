import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { sb, saveUpload, useSupabase } from "@/lib/db";
import { getSession } from "@/lib/session";
import { SURVEY_PDF_MAX } from "@/lib/surveyFields";

const BUCKET = process.env.SUPABASE_BUCKET?.trim() || "Urjacon PMSG";
const tooBig = () => NextResponse.json({ error: "PDF is larger than 10 MB" }, { status: 413 });

// The Survey List PDF (up to 10 MB). A Vercel function takes at most 4.5 MB, so with Supabase the browser sends the file
// straight to storage: POST { size } answers a one-time upload link. Without Supabase (local dev) POST the file itself here.
export async function POST(request) {
  if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const name = `Site-Survey/${randomUUID()}.pdf`;
  const url = `/api/files/${name}`;
  if (!useSupabase) {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || file.type !== "application/pdf") return NextResponse.json({ error: "Only PDF allowed" }, { status: 415 });
    if (file.size > SURVEY_PDF_MAX) return tooBig();
    await saveUpload(name, Buffer.from(await file.arrayBuffer()), file.type);
    return NextResponse.json({ url });
  }
  const { size } = await request.json().catch(() => ({}));
  if (!(Number(size) > 0 && Number(size) <= SURVEY_PDF_MAX)) return tooBig();
  const { data, error } = await sb().storage.from(BUCKET).createSignedUploadUrl(name);
  if (error) {
    console.error("survey pdf upload link failed:", error);
    return NextResponse.json({ error: "Could not start the upload. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ url, uploadUrl: data.signedUrl });
}

export async function GET() {
  return NextResponse.json({ direct: useSupabase });
}
