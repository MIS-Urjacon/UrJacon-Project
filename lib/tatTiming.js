import { tatFor } from "@/lib/workflow";
import { plannedDateFor, workingMsBetween } from "@/lib/tat";

// Planned / Actual / Delay of one case on one page (shared by every step table).
//  - Planned Date of a case still waiting is worked out live from its Timestamp and the page's CURRENT TAT rule (Settings > TAT),
//    so a rule applies to waiting cases at once.
//  - A finished page keeps the Planned Date saved when it was reached. If that date carries no TAT (the page was reached
//    before its rule existed) the current rule is applied to its Timestamp instead, so History is never empty for a page that has a rule.
//  - Result for a finished page (Actual Date known), by Actual minus Planned:
//      status "late"   Delayed by delayMs      "early"  Early by delayMs      "ontime"  within a minute of the Planned Date
//      status "none"   the page has no TAT (nothing to compare with)
//    Hours rules measure working time only (a task planned for 18:00 and done at 10:00 next morning is on time), days rules
//    measure calendar time.
const ONTIME_MS = 60000;
export function scheduleTiming(sch, step, tat, now) {
  const rule = tatFor(step, tat);
  const ts = sch?.timestamp;
  const done = Boolean(sch?.actualDate);
  const fromRule = ts && tat ? plannedDateFor(ts, rule, tat.workingHours) : null;
  const hasTat = (planned) => Boolean(ts && planned && new Date(planned).getTime() > new Date(ts).getTime());
  const planned = !done && fromRule ? fromRule : hasTat(sch?.plannedDate) || !fromRule ? sch?.plannedDate : fromRule;
  if (!hasTat(planned)) return { planned, actual: sch?.actualDate, delayMs: null, status: "none" };
  const end = done ? new Date(sch.actualDate).getTime() : now;
  if (!end) return { planned, actual: sch?.actualDate, delayMs: null, status: "none" };
  const due = new Date(planned).getTime();
  const span = (from, to) => (to <= from ? 0 : rule.unit === "hours" ? workingMsBetween(new Date(from), new Date(to), tat?.workingHours) : to - from);
  const lateMs = span(due, end);
  if (lateMs >= ONTIME_MS) return { planned, actual: sch?.actualDate, delayMs: lateMs, status: "late" };
  const earlyMs = span(end, due);
  if (done && earlyMs >= ONTIME_MS) return { planned, actual: sch?.actualDate, delayMs: earlyMs, status: "early" };
  return { planned, actual: sch?.actualDate, delayMs: 0, status: done ? "ontime" : "waiting" };
}

export function formatDelay(ms, unit) {
  const minutes = Math.max(1, Math.round(ms / 60000));
  const d = Math.floor(minutes / 1440);
  const h = Math.floor((unit === "days" ? minutes % 1440 : minutes) / 60);
  const m = minutes % 60;
  return [unit === "days" && d ? `${d}d` : "", h ? `${h}h` : "", m ? `${m}m` : ""].filter(Boolean).join(" ") || "0m";
}
