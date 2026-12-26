// The period choice of the Dashboard. Days are India days.
export const PERIODS = [
  { key: "today", label: "Today" },
  { key: "7d", label: "Last 7 days" },
  { key: "30d", label: "Last 30 days" },
  { key: "month", label: "This month" },
];
export const DEFAULT_PERIOD = "7d";

const IST_MS = 5.5 * 3600 * 1000;
const DAY_MS = 86400000;

// "2026-12-26" of a moment, in India.
export const indiaDay = (value) => new Date(new Date(value).getTime() + IST_MS).toISOString().slice(0, 10);

// `from` = where the period starts (ISO). `days` = the days of the daily chart: the period itself, but never fewer than
// the last 7 days (one single bar says nothing); `chartFrom` is where those start.
export function periodRange(key, now = Date.now()) {
  const period = PERIODS.find((item) => item.key === key) ?? PERIODS.find((item) => item.key === DEFAULT_PERIOD);
  const today = Date.parse(`${indiaDay(now)}T00:00:00Z`);
  const length = { today: 1, "7d": 7, "30d": 30, month: Number(indiaDay(now).slice(8)) }[period.key];
  const chartLength = Math.max(7, length);
  const startOf = (n) => new Date(today - (n - 1) * DAY_MS - IST_MS).toISOString();
  return {
    key: period.key,
    label: period.label,
    from: startOf(length),
    chartFrom: startOf(chartLength),
    chartLabel: chartLength === length ? period.label : "Last 7 days",
    days: Array.from({ length: chartLength }, (_, i) => new Date(today - (chartLength - 1 - i) * DAY_MS).toISOString().slice(0, 10)),
  };
}
