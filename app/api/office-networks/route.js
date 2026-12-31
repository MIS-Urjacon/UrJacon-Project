import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/session";
import { clientIp } from "@/lib/officeIp";
import { readOfficeNetworks, addOfficeNetwork, removeOfficeNetwork, cleanNetwork } from "@/lib/officeNetworks";

// Settings > Users > Office Wi-Fi (admin only).
const answer = async (request) => NextResponse.json({ networks: await readOfficeNetworks(), yourIp: clientIp(request.headers) });

export async function GET(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  return answer(request);
}

export async function POST(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const body = await request.json().catch(() => ({}));
  const { ip, error } = cleanNetwork(body.ip);
  if (error) return NextResponse.json({ error }, { status: 400 });
  await addOfficeNetwork({ ip, label: String(body.label ?? "").trim().slice(0, 60), createdBy: auth.user.name });
  return answer(request);
}

export async function DELETE(request) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const id = Number(request.nextUrl.searchParams.get("id"));
  if (!Number.isInteger(id)) return NextResponse.json({ error: "Network not found" }, { status: 404 });
  await removeOfficeNetwork(id);
  return answer(request);
}
