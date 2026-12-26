import { loadUpload } from "@/lib/db";

// "<uuid>.ext" (older uploads) or "<Folder>/<uuid>.ext"; also the images migrated from the Bitrix folder:
// "Documents/<bp>-<document>[-<n>]-<hash8>.ext" (lib: scripts of the bucket migration).
const NAME_RE = /^([A-Za-z-]+\/)?([a-f0-9-]{36}|[0-9]{3,13}-[a-z0-9-]+-[a-f0-9]{8})\.(jpg|jpeg|png|webp|gif|pdf)$/;
const MIME = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  pdf: "application/pdf",
};

export async function GET(_request, { params }) {
  const { path } = await params;
  const name = path.map(decodeURIComponent).join("/");
  if (!NAME_RE.test(name)) return new Response("Not found", { status: 404 });
  try {
    const buf = await loadUpload(name);
    if (!buf) return new Response("Not found", { status: 404 });
    // A large file is streamed: a Vercel function may not answer more than 4.5 MB in one piece.
    return new Response(buf.length > 4 * 1024 * 1024 ? new Blob([buf]).stream() : buf, {
      headers: {
        "Content-Type": MIME[name.split(".").pop()],
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
