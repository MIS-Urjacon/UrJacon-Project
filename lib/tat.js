// Turnaround time (TAT) engine. Pure functions (no server imports), used by the server when a case reaches a step and
// by Settings > TAT for its preview.
//
// A step's TAT is a type + a value. Three types:
//   days             "TAT in Days"                                      calendar days after the Timestamp
//   hoursInside      "TAT in Hours (timestamp inside working hours)"    working hours, counted from the Timestamp
//   hoursOutside     "TAT in Hours (timestamp outside working hours)"   working hours, counted from the next opening
// Hours run only inside the working hours (Settings > TAT; default: the sheets' Config tab, 09:00-18:00 India time,
// Sunday off), so a case that arrives at night or on a Sunday starts counting at the next opening under either hours type.
// A value of 0 never moves the Planned Date (it equals the Timestamp), whatever the type.
const IST_MS = 5.5 * 3600 * 1000;
const DAY_MS = 86400000;

export const TAT_KINDS = {
  hoursInside: { label: "TAT in Hours (Timestamp inside the Working Hours)", hint: "Counts office hours only", unit: "hours", mode: "inside" },
  hoursOutside: { label: "TAT in Hours (Timestamp outside the Working Hours)", hint: "Night or early entry counts from the next office opening", unit: "hours", mode: "outside" },
  days: { label: "TAT in Days", hint: "N calendar days after the timestamp", unit: "days", mode: "inside" },
};

// open / close are minutes after midnight (India time); sundayOff skips Sundays.
export const DEFAULT_WORKING_HOURS = { open: 9 * 60, close: 18 * 60, sundayOff: true };

export function cleanWorkingHours(input) {
  const wh = { ...DEFAULT_WORKING_HOURS, ...(input ?? {}) };
  const open = Math.round(Number(wh.open));
  const close = Math.round(Number(wh.close));
  if (!Number.isFinite(open) || !Number.isFinite(close) || open < 0 || close > 1440 || open >= close) return { ...DEFAULT_WORKING_HOURS, sundayOff: wh.sundayOff !== false };
  return { open, close, sundayOff: wh.sundayOff !== false };
}

export function cleanTat(input) {
  const unit = input?.unit === "hours" ? "hours" : "days";
  const value = Number(input?.value);
  return { unit, mode: unit === "hours" && input?.mode === "outside" ? "outside" : "inside", value: Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0 };
}

// IST wall-clock parts of a moment.
const wall = (date) => new Date(new Date(date).getTime() + IST_MS);
const dayStart = (t) => Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());

export function isInsideWorkingHours(date, workingHours) {
  const wh = cleanWorkingHours(workingHours);
  const t = wall(date);
  if (Number.isNaN(t.getTime())) return false;
  if (wh.sundayOff && t.getUTCDay() === 0) return false;
  const at = t.getTime() - dayStart(t);
  return at >= wh.open * 60000 && at < wh.close * 60000;
}

// The first working moment at or after `date` (the date itself when it is inside working hours).
export function nextWorkingStart(date, workingHours) {
  const wh = cleanWorkingHours(workingHours);
  let t = wall(date);
  if (Number.isNaN(t.getTime())) return null;
  for (let guard = 0; guard < 400; guard++) {
    const open = dayStart(t) + wh.open * 60000;
    const close = dayStart(t) + wh.close * 60000;
    if ((wh.sundayOff && t.getUTCDay() === 0) || t.getTime() >= close) { t = new Date(open + DAY_MS); continue; }
    if (t.getTime() < open) t = new Date(open);
    return new Date(t.getTime() - IST_MS);
  }
  return null;
}

// `ms` of working time after `from` (the clock only runs inside working hours).
export function addWorkingMs(from, ms, workingHours) {
  const wh = cleanWorkingHours(workingHours);
  let t = wall(from);
  if (Number.isNaN(t.getTime())) return null;
  let left = ms;
  for (let guard = 0; guard < 400; guard++) {
    const open = dayStart(t) + wh.open * 60000;
    const close = dayStart(t) + wh.close * 60000;
    if ((wh.sundayOff && t.getUTCDay() === 0) || t.getTime() >= close) { t = new Date(open + DAY_MS); continue; }
    if (t.getTime() < open) t = new Date(open);
    const room = close - t.getTime();
    if (left <= room) return new Date(t.getTime() + left - IST_MS);
    left -= room;
    t = new Date(close);
  }
  return null;
}

// The type key of a rule (days / hoursInside / hoursOutside).
export function tatKind(tat) {
  const { unit, mode } = cleanTat(tat);
  return unit === "days" ? "days" : mode === "outside" ? "hoursOutside" : "hoursInside";
}

// Planned Date (ISO) for a Timestamp (ISO) and a step's TAT.
export function plannedDateFor(timestamp, tat, workingHours) {
  const { unit, value } = cleanTat(tat);
  const base = new Date(timestamp);
  if (Number.isNaN(base.getTime())) return timestamp;
  if (value === 0) return base.toISOString();
  if (unit === "days") return new Date(base.getTime() + value * DAY_MS).toISOString();
  // Inside working hours the clock starts now; outside, it starts at the next opening (nextWorkingStart is the date
  // itself when inside).
  const from = nextWorkingStart(base, workingHours);
  const out = from && addWorkingMs(from, value * 3600000, workingHours);
  return out ? out.toISOString() : base.toISOString();
}

// Working time between two moments (the part of [from, to] that falls inside working hours), in ms.
export function workingMsBetween(from, to, workingHours) {
  const wh = cleanWorkingHours(workingHours);
  const a = new Date(from).getTime();
  const b = new Date(to).getTime();
  if (!(b > a)) return 0;
  let total = 0;
  let day = dayStart(new Date(a + IST_MS));
  const last = dayStart(new Date(b + IST_MS));
  for (let guard = 0; day <= last && guard < 4000; guard++, day += DAY_MS) {
    if (wh.sundayOff && new Date(day).getUTCDay() === 0) continue;
    const start = Math.max(day + wh.open * 60000, a + IST_MS);
    const end = Math.min(day + wh.close * 60000, b + IST_MS);
    if (end > start) total += end - start;
  }
  return total;
}
