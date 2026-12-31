// "Office only" login: matching a request's public IP against the office networks. No Node APIs, proxy.js uses it too.
export const OFFICE_ONLY_MESSAGE = "You can log in only from the office Wi-Fi.";

export const normalizeIp = (value) => String(value ?? "").trim().toLowerCase().replace(/^::ffff:(?=\d+\.)/, "");

// The public IP of the request. Vercel sets these headers itself, so the browser cannot fake them.
export const clientIp = (headers) =>
  normalizeIp(headers.get("x-real-ip") || (headers.get("x-forwarded-for") ?? "").split(",")[0]);

const v4 = (ip) => {
  const parts = ip.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^\d{1,3}$/.test(p) || Number(p) > 255)) return null;
  return parts.reduce((n, p) => n * 256 + Number(p), 0);
};

// `list` = IPs or IPv4 ranges ("203.0.113.0/24"). No list = the user is not restricted.
export function ipAllowed(ip, list) {
  if (!Array.isArray(list)) return true;
  return list.some((entry) => {
    const [base, bits] = String(entry).split("/");
    if (!bits) return normalizeIp(base) === ip;
    const a = v4(ip);
    const b = v4(base);
    if (a === null || b === null) return false;
    const size = 2 ** (32 - Number(bits));
    return Math.floor(a / size) === Math.floor(b / size);
  });
}
