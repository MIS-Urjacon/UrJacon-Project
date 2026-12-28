// IMS: small pieces used by the page and its popups.
export const todayIst = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
export const num = (n) => Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const dayText = (value) => {
  const d = new Date(`${value}T00:00:00`);
  return !value || Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" });
};
export async function postIms(body) {
  try {
    const res = await fetch("/api/ims", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const j = await res.json().catch(() => ({}));
    return res.ok ? j : { error: j.error ?? `The server could not save this (error ${res.status})` };
  } catch {
    return { error: "No connection. Please try again." };
  }
}
