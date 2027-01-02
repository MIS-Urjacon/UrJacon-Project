// Where the moon really is and how much of it is lit, worked out from the date (short astronomical formulas, good to about a
// degree; no API and no location permission). The place is fixed at Raipur: the difference across Odisha / Chhattisgarh is tiny.
const RAD = Math.PI / 180;
const LAT = 21.25 * RAD;
const LON = 81.63; // degrees east
const TILT = 23.4397 * RAD;

export function moonNow(date) {
  const d = date.getTime() / 86400000 - 10957.5; // days since 1 January 2000, 12:00 UTC
  const anomaly = (134.963 + 13.064993 * d) * RAD;
  const long = (218.316 + 13.176396 * d) * RAD + 6.289 * RAD * Math.sin(anomaly);
  const lat = 5.128 * RAD * Math.sin((93.272 + 13.22935 * d) * RAD);
  const ascension = Math.atan2(Math.sin(long) * Math.cos(TILT) - Math.tan(lat) * Math.sin(TILT), Math.cos(long));
  const dec = Math.asin(Math.sin(lat) * Math.cos(TILT) + Math.cos(lat) * Math.sin(TILT) * Math.sin(long));
  // Hour angle: 0 when the moon is due south, negative while it is still rising in the east.
  const angle = (280.16 + 360.9856235 * d + LON) * RAD - ascension;
  const hour = Math.atan2(Math.sin(angle), Math.cos(angle));
  const half = Math.acos((Math.sin(0.133 * RAD) - Math.sin(LAT) * Math.sin(dec)) / (Math.cos(LAT) * Math.cos(dec)));
  // Phase: how far the moon is ahead of the sun.
  const sunAnomaly = (357.5291 + 0.98560028 * d) * RAD;
  const sunLong = sunAnomaly + (1.9148 * Math.sin(sunAnomaly) + 0.02 * Math.sin(2 * sunAnomaly)) * RAD + 102.9372 * RAD + Math.PI;
  const ahead = (((long - sunLong) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  return {
    up: Math.abs(hour) < half,
    t: Math.min(Math.max((hour + half) / (2 * half), 0), 1), // 0 = rising (left), 1 = setting (right)
    lit: (1 - Math.cos(ahead)) / 2, // 0 new moon, 1 full moon
    waxing: ahead < Math.PI,
  };
}

// The lit part of a disc of radius r: the outer half circle and the curved shadow line. A waning moon is this mirrored.
export function litPath(lit, r) {
  const rx = (r * Math.abs(1 - 2 * lit)).toFixed(2);
  return `M0 ${-r}A${r} ${r} 0 0 1 0 ${r}A${rx} ${r} 0 0 ${lit < 0.5 ? 0 : 1} 0 ${-r}Z`;
}
