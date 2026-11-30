// Working-hours clock of the Urjacon sheets (Config tab): 09:00-18:00 India time, Sunday off.
// addWorkingHours(date, 8) -> the moment 8 working hours after `date`. Used for the TAT of Issues & Problems.
const IST_MS = 5.5 * 3600 * 1000;
const OPEN = 9;
const CLOSE = 18;

// Work in "IST wall-clock" time: shift by +5:30, use the UTC getters, shift back at the end.
export function addWorkingHours(from, hours) {
  let t = new Date(new Date(from).getTime() + IST_MS);
  if (Number.isNaN(t.getTime())) return null;
  let left = hours * 3600 * 1000;
  for (let guard = 0; guard < 400; guard++) {
    const open = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), OPEN);
    const close = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), CLOSE);
    if (t.getUTCDay() === 0 || t.getTime() >= close) {
      t = new Date(open + 24 * 3600 * 1000); // next day, opening time
      continue;
    }
    if (t.getTime() < open) t = new Date(open);
    const room = close - t.getTime();
    if (left <= room) return new Date(t.getTime() + left - IST_MS);
    left -= room;
    t = new Date(close);
  }
  return null;
}
