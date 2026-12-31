export interface SolarPosition {
  /** Normalized unit vector pointing toward the sun in Three.js Y-up world space */
  dirX: number;
  dirY: number;
  dirZ: number;
  /** World-space light offset position at distance `dist` */
  x: number;
  y: number;
  z: number;
  elevationDeg: number;
  azimuthDeg: number;
  dayFactor: number;
  dawnFactor: number;
  nightFactor: number;
}

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/**
 * Computes astronomical sun position from calendar date, local solar hour (0..24),
 * and geographic latitude (default Srinagar, Jammu & Kashmir: 34.08°N).
 * Uses NOAA solar declination & equation-of-time approximations.
 */
export function computeSolarPosition(
  date: Date,
  hourOfDay: number,
  latitudeDeg = 34.08,
  distance = 92,
): SolarPosition {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const diffMs = date.getTime() - startOfYear.getTime();
  const dayOfYear = Math.max(1, Math.min(366, Math.floor(diffMs / 86400000)));

  // Fractional year gamma in radians
  const gamma = ((2 * Math.PI) / 365) * (dayOfYear - 1 + (hourOfDay - 12) / 24);

  // Solar declination angle (radians)
  const decl =
    0.006918 -
    0.399912 * Math.cos(gamma) +
    0.070257 * Math.sin(gamma) -
    0.006758 * Math.cos(2 * gamma) +
    0.000907 * Math.sin(2 * gamma) -
    0.002697 * Math.cos(3 * gamma) +
    0.00148 * Math.sin(3 * gamma);

  const lat = latitudeDeg * DEG_TO_RAD;
  const hourAngle = (hourOfDay - 12) * 15 * DEG_TO_RAD;

  // Solar elevation angle
  const sinElev =
    Math.sin(lat) * Math.sin(decl) +
    Math.cos(lat) * Math.cos(decl) * Math.cos(hourAngle);
  const elev = Math.asin(Math.max(-1, Math.min(1, sinElev)));

  // Solar azimuth angle (0 = North, PI/2 = East, PI = South, 3PI/2 = West)
  const cosAzDenom = Math.max(0.0001, Math.cos(lat) * Math.cos(elev));
  const cosAz = Math.max(
    -1,
    Math.min(1, (Math.sin(decl) - Math.sin(lat) * Math.sin(elev)) / cosAzDenom),
  );
  let az = Math.acos(cosAz);
  if (hourAngle > 0) az = Math.PI * 2 - az;

  const cosEl = Math.cos(elev);
  const dirX = Math.sin(az) * cosEl;
  const dirY = Math.sin(elev);
  const dirZ = -Math.cos(az) * cosEl;

  const elevationDeg = elev * RAD_TO_DEG;
  const azimuthDeg = az * RAD_TO_DEG;

  const dayFactor = Math.max(0, Math.min(1, (elevationDeg + 4) / 26));
  const dawnFactor = Math.max(
    0,
    Math.min(1, 1 - Math.abs(elevationDeg - 3.5) / 11.5),
  );
  const nightFactor = Math.max(0, Math.min(1, 1 - (elevationDeg + 6) / 14));

  return {
    dirX,
    dirY,
    dirZ,
    x: dirX * distance,
    y: Math.max(-24, dirY * distance),
    z: dirZ * distance,
    elevationDeg,
    azimuthDeg,
    dayFactor,
    dawnFactor,
    nightFactor,
  };
}

/**
 * Returns live Indian Standard Time (IST, UTC+5:30) wall-clock parts
 * independent of the player's device timezone.
 */
export function getIndiaClockParts(now = new Date()): {
  hours: number;
  minutes: number;
  seconds: number;
  day: number;
  monthLong: string;
  weekdayShort: string;
  year: number;
} {
  const istMs = now.getTime() + (now.getTimezoneOffset() + 330) * 60000;
  const ist = new Date(istMs);
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  return {
    hours: ist.getHours(),
    minutes: ist.getMinutes(),
    seconds: ist.getSeconds(),
    day: ist.getDate(),
    monthLong: months[ist.getMonth()],
    weekdayShort: weekdays[ist.getDay()],
    year: ist.getFullYear(),
  };
}
