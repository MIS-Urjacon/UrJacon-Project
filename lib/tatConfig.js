import { readDoc, writeDoc } from "@/lib/db";
import { db, tx, useDb } from "@/lib/pg";
import { ALL_STEPS, TAT_DAYS } from "@/lib/workflow";
import { cleanTat, cleanWorkingHours, DEFAULT_WORKING_HOURS } from "@/lib/tat";

// Settings > TAT, server side. Shape: { steps: { [stepKey]: { unit, value } }, workingHours: { open, close, sundayOff } }.
// Every step is always present (a step nobody set keeps its TAT_DAYS number in days). Database: steps.tat_unit /
// tat_value + the working_hours row (migration 20261205100000_tat_settings); dev without a database: data/tat-config.json.

export const TAT_STEPS = ALL_STEPS.filter((key) => key in TAT_DAYS);

function complete(saved) {
  const steps = {};
  for (const key of TAT_STEPS) steps[key] = cleanTat(saved?.steps?.[key] ?? { unit: "days", value: TAT_DAYS[key] });
  return { steps, workingHours: cleanWorkingHours(saved?.workingHours ?? DEFAULT_WORKING_HOURS) };
}

async function readStored() {
  if (!useDb) return (await readDoc("tat-config")) ?? null;
  try {
    const sql = db();
    const [stepRows, hourRows] = await Promise.all([
      sql`select step_key, tat_unit, tat_mode, tat_value from steps`,
      sql`select open_minute, close_minute, sunday_off from working_hours where id = 1`,
    ]);
    const steps = {};
    for (const r of stepRows) steps[r.step_key] = { unit: r.tat_unit, mode: r.tat_mode, value: Number(r.tat_value) };
    const h = hourRows[0];
    return { steps, workingHours: h ? { open: h.open_minute, close: h.close_minute, sundayOff: h.sunday_off } : undefined };
  } catch {
    return null; // migration not applied yet: the built-in TAT_DAYS numbers apply
  }
}

let cache = null; // { at, promise } a few seconds, so a busy page does not read it on every submit
export async function readTatConfig() {
  if (!cache || Date.now() - cache.at > 5000) {
    const entry = { at: Date.now(), promise: readStored().then(complete) };
    entry.promise.catch(() => { if (cache === entry) cache = null; });
    cache = entry;
  }
  return structuredClone(await cache.promise);
}

export async function writeTatConfig(input) {
  const next = complete(input);
  cache = null;
  if (!useDb) { await writeDoc("tat-config", next); return next; }
  await tx(async (sql) => {
    for (const [key, t] of Object.entries(next.steps)) {
      await sql`update steps set tat_unit = ${t.unit}, tat_mode = ${t.mode}, tat_value = ${t.value} where step_key = ${key}`;
    }
    const w = next.workingHours;
    await sql`insert into working_hours (id, open_minute, close_minute, sunday_off) values (1, ${w.open}, ${w.close}, ${w.sundayOff})
      on conflict (id) do update set open_minute = excluded.open_minute, close_minute = excluded.close_minute, sunday_off = excluded.sunday_off`;
  });
  return next;
}
