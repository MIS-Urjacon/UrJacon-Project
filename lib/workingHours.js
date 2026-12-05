// Working-hours clock of the Urjacon sheets (Config tab): 09:00-18:00 India time, Sunday off.
// addWorkingHours(date, 8) -> the moment 8 working hours after `date`. Used for the TAT of Issues & Problems.
// The calculation lives in lib/tat.js (which Settings > TAT can configure); this keeps the sheet defaults.
import { DEFAULT_WORKING_HOURS, addWorkingMs } from "@/lib/tat";

export function addWorkingHours(from, hours) {
  return addWorkingMs(from, hours * 3600 * 1000, DEFAULT_WORKING_HOURS);
}
