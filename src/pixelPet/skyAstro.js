// Pure Offline, Zero-Permission Astronomy Helper
// Computes solar elevation, daylight progress, seasonal arc, and lunar phase

const TZ_COORDS = {
  'America/New_York': { lat: 40.7, lonStd: -75, hemi: 'N' },
  'America/Chicago': { lat: 41.9, lonStd: -90, hemi: 'N' },
  'America/Denver': { lat: 39.7, lonStd: -105, hemi: 'N' },
  'America/Los_Angeles': { lat: 34.1, lonStd: -120, hemi: 'N' },
  'America/Toronto': { lat: 43.7, lonStd: -75, hemi: 'N' },
  'America/Vancouver': { lat: 49.3, lonStd: -120, hemi: 'N' },
  'America/Mexico_City': { lat: 19.4, lonStd: -90, hemi: 'N' },
  'America/Sao_Paulo': { lat: -23.5, lonStd: -45, hemi: 'S' },
  'America/Argentina/Buenos_Aires': { lat: -34.6, lonStd: -45, hemi: 'S' },
  'Europe/London': { lat: 51.5, lonStd: 0, hemi: 'N' },
  'Europe/Dublin': { lat: 53.3, lonStd: 0, hemi: 'N' },
  'Europe/Paris': { lat: 48.9, lonStd: 15, hemi: 'N' },
  'Europe/Berlin': { lat: 52.5, lonStd: 15, hemi: 'N' },
  'Europe/Madrid': { lat: 40.4, lonStd: 15, hemi: 'N' },
  'Europe/Rome': { lat: 41.9, lonStd: 15, hemi: 'N' },
  'Europe/Amsterdam': { lat: 52.4, lonStd: 15, hemi: 'N' },
  'Europe/Stockholm': { lat: 59.3, lonStd: 15, hemi: 'N' },
  'Asia/Tokyo': { lat: 35.7, lonStd: 135, hemi: 'N' },
  'Asia/Seoul': { lat: 37.6, lonStd: 135, hemi: 'N' },
  'Asia/Shanghai': { lat: 31.2, lonStd: 120, hemi: 'N' },
  'Asia/Singapore': { lat: 1.3, lonStd: 120, hemi: 'N' },
  'Asia/Kolkata': { lat: 22.6, lonStd: 82.5, hemi: 'N' },
  'Asia/Dubai': { lat: 25.2, lonStd: 60, hemi: 'N' },
  'Australia/Sydney': { lat: -33.9, lonStd: 150, hemi: 'S' },
  'Australia/Melbourne': { lat: -37.8, lonStd: 150, hemi: 'S' },
  'Pacific/Auckland': { lat: -36.8, lonStd: 180, hemi: 'S' },
  'Africa/Johannesburg': { lat: -26.2, lonStd: 30, hemi: 'S' },
  'Africa/Cairo': { lat: 30.0, lonStd: 30, hemi: 'N' },
};

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const degToRad = (d) => (d * Math.PI) / 180;
const radToDeg = (r) => (r * 180) / Math.PI;

export function getRoughLocation() {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const hit = TZ_COORDS[tz];
    if (hit) {
      return {
        lat: clamp(hit.lat, -60, 60),
        lonStd: hit.lonStd,
        hemi: hit.hemi,
      };
    }
  } catch {
    // Fallback
  }
  return { lat: 45, lonStd: 0, hemi: 'N' };
}

export function getDayOfYear(date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date - start + (start.getTimezoneOffset() - date.getTimezoneOffset()) * 60000;
  return Math.max(1, Math.min(366, Math.floor(diff / 86400000)));
}

export function getMoonPhase(nowMs = Date.now()) {
  const synodicMs = 29.530588853 * 86400000;
  const refNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  return (((nowMs - refNewMoon) / synodicMs) % 1 + 1) % 1;
}

export function getMoonPhaseName(phase) {
  if (phase < 0.06 || phase >= 0.94) return 'New Moon';
  if (phase < 0.19) return 'Waxing Crescent';
  if (phase < 0.31) return 'First Quarter';
  if (phase < 0.44) return 'Waxing Gibbous';
  if (phase < 0.56) return 'Full Moon';
  if (phase < 0.69) return 'Waning Gibbous';
  if (phase < 0.81) return 'Last Quarter';
  return 'Waning Crescent';
}

export function computeSkyAstro(date = new Date(), override = {}) {
  const loc = getRoughLocation();
  const latDeg = clamp(loc.lat, -60, 60);
  const latRad = degToRad(latDeg);

  const dayOfYear = override.dayOfYear ?? getDayOfYear(date);
  const declDeg = 23.44 * Math.sin(((2 * Math.PI) / 365) * (dayOfYear - 81));
  const declRad = degToRad(declDeg);

  const cosW0 = clamp(-Math.tan(latRad) * Math.tan(declRad), -0.98, 0.98);
  const w0Deg = radToDeg(Math.acos(cosW0));
  const halfDayHours = w0Deg / 15;

  // Approximate local solar noon (accounting for DST offset if active)
  const janOffset = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
  const dstHours = (janOffset - date.getTimezoneOffset()) / 60;
  const solarNoon = 12 + dstHours;

  const sunriseHour = solarNoon - halfDayHours;
  const sunsetHour = solarNoon + halfDayHours;

  const rawHour =
    override.hour !== undefined
      ? override.hour
      : date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;

  const wDeg = (rawHour - solarNoon) * 15;
  const sinAlt =
    Math.sin(latRad) * Math.sin(declRad) +
    Math.cos(latRad) * Math.cos(declRad) * Math.cos(degToRad(wDeg));
  const elevationDeg = radToDeg(Math.asin(clamp(sinAlt, -1, 1)));

  const daySpan = Math.max(1, sunsetHour - sunriseHour);
  const dayProgress = clamp((rawHour - sunriseHour) / daySpan, 0, 1);

  const nightSpan = Math.max(1, 24 - daySpan);
  let nightProgress = 0;
  if (rawHour >= sunsetHour) {
    nightProgress = clamp((rawHour - sunsetHour) / nightSpan, 0, 1);
  } else if (rawHour < sunriseHour) {
    nightProgress = clamp((rawHour + 24 - sunsetHour) / nightSpan, 0, 1);
  }

  // Seasonal peak factor (0 = winter solstice, 1 = summer solstice in local hemisphere)
  const hemiSign = loc.hemi === 'S' ? -1 : 1;
  const seasonalPeakFactor = clamp((declDeg * hemiSign + 23.44) / 46.88, 0, 1);

  const moonPhase = override.moonPhase !== undefined ? override.moonPhase : getMoonPhase(date.getTime());
  const moonPhaseName = getMoonPhaseName(moonPhase);

  return {
    hemi: loc.hemi,
    dayOfYear,
    declDeg,
    sunriseHour,
    sunsetHour,
    solarNoon,
    hour: rawHour,
    elevationDeg,
    dayProgress,
    nightProgress,
    isDaylight: elevationDeg > -2,
    seasonalPeakFactor,
    moonPhase,
    moonPhaseName,
  };
}
