// Qibla direction & distance to the Kaaba (Masjid al-Haram, Makkah).
const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

const dtr = (d: number) => (d * Math.PI) / 180;
const rtd = (r: number) => (r * 180) / Math.PI;

/** Great-circle initial bearing from (lat,lng) to the Kaaba, degrees from true north (0–360). */
export function qiblaBearing(lat: number, lng: number, accuracyMetres = 0): number | null {
  // A direction is undefined if the destination lies inside the GPS error circle.
  if (distanceKm(lat, lng) * 1000 <= Math.max(0, accuracyMetres)) return null;
  const phi = dtr(lat), phiK = dtr(KAABA_LAT);
  const dL = dtr(KAABA_LNG - lng);
  const b = rtd(Math.atan2(Math.sin(dL), Math.cos(phi) * Math.tan(phiK) - Math.sin(phi) * Math.cos(dL)));
  return (b + 360) % 360;
}

/** Great-circle distance to the Kaaba in kilometres (haversine). */
function distanceKm(lat: number, lng: number): number {
  const R = 6371;
  const dPhi = dtr(KAABA_LAT - lat);
  const dL = dtr(KAABA_LNG - lng);
  const a = Math.sin(dPhi / 2) ** 2 + Math.cos(dtr(lat)) * Math.cos(dtr(KAABA_LAT)) * Math.sin(dL / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(0, 1 - a)));
}

export function qiblaDistanceKm(lat: number, lng: number): number {
  return Math.round(distanceKm(lat, lng));
}

export function makkahQiblaNote(lang: 'ar' | 'en' | 'ur'): string {
  return {
    ar: 'داخل مكة يختلف اتجاه القبلة باختلاف موقعك من الكعبة. حدّد موقعك أو اتّبع علامات القبلة في المسجد.',
    en: 'In Makkah, the Qibla depends on where you are relative to the Kaaba. Use your location or follow the mosque’s Qibla markers.',
    ur: 'مکہ مکرمہ میں قبلے کا رخ کعبہ کے لحاظ سے آپ کے مقام پر منحصر ہے۔ اپنا مقام معلوم کریں یا مسجد میں قبلے کے نشانات دیکھیں۔',
  }[lang];
}

// Offset at an instant, independent of the browser's own DST rules.
const zoneClocks = new Map<string, Intl.DateTimeFormat>();
export function zoneOffsetHours(zone: string, date: Date): number {
  let clock = zoneClocks.get(zone);
  if (!clock) {
    clock = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric',
      day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric',
    });
    zoneClocks.set(zone, clock);
  }
  const parts: Record<string, number> = {};
  for (const p of clock.formatToParts(date)) if (p.type !== 'literal') parts[p.type] = Number(p.value);
  const wall = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second);
  return (wall - Math.floor(date.getTime() / 1000) * 1000) / 3600000;
}

/** Compass point label for a bearing, in ar/en/ur. */
const POINTS = [
  { ar: 'الشمال', en: 'N', ur: 'شمال' }, { ar: 'الشمال الشرقي', en: 'NE', ur: 'شمال مشرق' },
  { ar: 'الشرق', en: 'E', ur: 'مشرق' }, { ar: 'الجنوب الشرقي', en: 'SE', ur: 'جنوب مشرق' },
  { ar: 'الجنوب', en: 'S', ur: 'جنوب' }, { ar: 'الجنوب الغربي', en: 'SW', ur: 'جنوب مغرب' },
  { ar: 'الغرب', en: 'W', ur: 'مغرب' }, { ar: 'الشمال الغربي', en: 'NW', ur: 'شمال مغرب' },
];
export function compassPoint(bearing: number): { ar: string; en: string; ur: string } {
  return POINTS[Math.round(((bearing % 360) / 45)) % 8];
}
