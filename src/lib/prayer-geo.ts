// Turning a GPS fix into a prayer-times location.
//
// The prayer cards used to answer "my location" with the first listed city in
// the browser's time zone. Everyone in Saudi Arabia shares Asia/Riyadh, so a
// visitor in Madinah (or Riyadh, or Jeddah) was always shown Makkah. Match by
// distance instead, and keep the real coordinates when no listed city is near.

interface Pt { lat: number; lng: number }

/** Great-circle distance in kilometres. */
export function distanceKm(a: Pt, b: Pt): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The listed city nearest to a point, if it lies within `maxKm` of it. */
export function nearestCity<T extends Pt>(p: Pt, cities: T[], maxKm = 50): T | null {
  let best: T | null = null;
  let bestKm = Infinity;
  for (const c of cities) {
    const km = distanceKm(p, c);
    if (km < bestKm) { best = c; bestKm = km; }
  }
  return bestKm <= maxKm ? best : null;
}

/** Same place for display purposes: same listed city, or two raw fixes a few km apart. */
export function samePlace(a: Pt & { key?: string }, b: Pt & { key?: string }): boolean {
  if (a.key || b.key) return a.key === b.key;
  return distanceKm(a, b) < 3;
}

/**
 * True only when the visitor has already allowed location for this site, so the
 * position can be refreshed on load without showing a permission prompt.
 */
export async function geoAlreadyGranted(): Promise<boolean> {
  try {
    if (!navigator.geolocation || !navigator.permissions?.query) return false;
    const s = await navigator.permissions.query({ name: 'geolocation' as PermissionName });
    return s.state === 'granted';
  } catch { return false; }
}
