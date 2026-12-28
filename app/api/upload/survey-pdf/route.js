import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { sb, saveUpload, useSupabase } from "@/lib/db";
import { getSession } from "@/lib/session";
import { SURVEY_PDF_MAX } from "@/lib/surveyFields";

const BUCKET = process.env.SUPABASE_BUCKET?.trim() || "Urjacon PMSG";
const tooBig = () => NextResponse.json({ error: "PDF is larger than 10 MB" }, { status: 413 });

const TYPES = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const wrongType = () => NextResponse.json({ error: "Only PDF or image allowed" }, { status: 415 });

// The Survey List file, a PDF or a picture (up to 10 MB). A Vercel function takes at most 4.5 MB, so with Supabase the browser sends the file
// straight to storage: POST { size, type } answers a one-time upload link. Without Supabase (local dev) POST the file itself here.
export async function POST(request) {
  if (!(await getSession())) return NextResponse.json({ error: "Not signed in" }, { status: 401 });
  const id = randomUUID();
  if (!useSupabase) {
    const file = (await request.formData()).get("file");
    if (!(file instanceof File) || !TYPES[file.type]) return wrongType();
    if (file.size > SURVEY_PDF_MAX) return tooBig();
    const name = `Site-Survey/${id}.${TYPES[file.type]}`;
    await saveUpload(name, Buffer.from(await file.arrayBuffer()), file.type);
    return NextResponse.json({ url: `/api/files/${name}` });
  }
  const { size, type = "application/pdf" } = await request.json().catch(() => ({}));
  if (!TYPES[type]) return wrongType();
  if (!(Number(size) > 0 && Number(size) <= SURVEY_PDF_MAX)) return tooBig();
  const name = `Site-Survey/${id}.${TYPES[type]}`;
  const { data, error } = await sb().storage.from(BUCKET).createSignedUploadUrl(name);
  if (error) {
    console.error("survey pdf upload link failed:", error);
    return NextResponse.json({ error: "Could not start the upload. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ url: `/api/files/${name}`, uploadUrl: data.signedUrl });
}

export async function GET() {
  return NextResponse.json({ direct: useSupabase });
}
