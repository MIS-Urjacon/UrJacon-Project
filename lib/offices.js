import { readDoc, writeDoc } from "@/lib/db";
import { db, useDb } from "@/lib/pg";

// Office master (Settings > System Masters > Office): [{ code, address }]. Database table `offices`; dev without a
// database keeps them in data/offices.json.
export function cleanOffice(input) {
  const code = (input?.code ?? "").toString().trim().replace(/\s+/g, " ");
  const address = (input?.address ?? "").toString().trim().replace(/[ \t]+/g, " ");
  if (!code || code.length > 20) return { error: "Enter the Office Code (up to 20 characters)" };
  if (!address || address.length > 300) return { error: "Enter the Office Address (up to 300 characters)" };
  return { office: { code, address } };
}

export async function readOffices() {
  if (!useDb) return ((await readDoc("offices")) ?? []).slice().sort((a, b) => a.code.localeCompare(b.code));
  const rows = await db()`select code, address from offices order by sort_order, code`;
  return rows.map((r) => ({ code: r.code, address: r.address }));
}

// Add a new office or change the address of an existing code.
export async function saveOffice(office) {
  if (!useDb) {
    const list = ((await readDoc("offices")) ?? []).filter((o) => o.code !== office.code);
    return writeDoc("offices", [...list, office]);
  }
  await db()`insert into offices (code, address) values (${office.code}, ${office.address})
    on conflict (code) do update set address = excluded.address`;
}

export async function removeOffice(code) {
  if (!useDb) return writeDoc("offices", ((await readDoc("offices")) ?? []).filter((o) => o.code !== code));
  await db()`delete from offices where code = ${code}`;
}
