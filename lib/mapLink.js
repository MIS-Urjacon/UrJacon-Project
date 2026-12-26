// Latitude / longitude from what a person pastes: "20.29, 85.82" or a full Google Maps link. A short share link
// (maps.app.goo.gl) has no coordinates in it, so it cannot be read.
const N = "(-?\\d{1,3}(?:\\.\\d+)?)";
const PATTERNS = [
  `!3d${N}!4d${N}`, // the pin of a place link (before "@", which is only the middle of the view)
  `[?&](?:q|query|ll|destination)=(?:loc:)?${N}(?:,|%2C)(?:\\+|%20)?${N}`,
  `/(?:search|place|dir)/${N},(?:\\+|%20)?${N}`,
  `@${N},${N}`,
  `^\\s*${N}\\s*,\\s*${N}\\s*$`,
].map((p) => new RegExp(p, "i"));

export function readCoordinates(text) {
  for (const pattern of PATTERNS) {
    const found = pattern.exec(String(text ?? ""));
    if (!found) continue;
    const latitude = Number(Number(found[1]).toFixed(7));
    const longitude = Number(Number(found[2]).toFixed(7));
    if (Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180) return { latitude, longitude };
  }
  return null;
}
