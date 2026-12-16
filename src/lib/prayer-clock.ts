import { clockMinutes, computePrayerTimes, PRAYER_KEYS, type PrayerKey, type PrayerOptions } from './prayer';
import { zoneOffsetHours } from './qibla';

interface Place { zone: string; lat: number; lng: number }
const HOUR = 3600000;
const DAY = 24 * HOUR;

/** The instant of midnight on a wall clock, expressed as a UTC calendar date. */
export function cityDate(now: Date, zone: string): Date {
  const wall = now.getTime() + zoneOffsetHours(zone, now) * HOUR;
  return new Date(Math.floor(wall / DAY) * DAY);
}

/** day is UTC midnight for the intended city date, never the viewer's date. */
export function prayerDay(day: Date, p: Place, opts: PrayerOptions) {
  const civil = new Date(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 12);
  const noon = new Date(day.getTime() + 12 * HOUR);
  const offset = zoneOffsetHours(p.zone, noon);
  const times = computePrayerTimes(civil, p.lat, p.lng, offset, opts);
  // A clock change can fall between two prayers. Resolve it at each event
  // on transition days, using the unshifted astronomical instant.
  if (zoneOffsetHours(p.zone, new Date(noon.getTime() - DAY)) !== offset ||
      zoneOffsetHours(p.zone, new Date(noon.getTime() + DAY)) !== offset) {
    for (const key of PRAYER_KEYS) {
      if (!Number.isFinite(times[key])) continue;
      const event = new Date(day.getTime() + (times[key] - offset) * HOUR);
      times[key] += zoneOffsetHours(p.zone, event) - offset;
    }
  }
  return times;
}

/** Count to the same rounded time the user sees, including across midnight. */
export function livePrayer(now: Date, place: Place, opts: PrayerOptions) {
  const day = cityDate(now, place.zone);
  const times = prayerDay(day, place, opts);
  const wall = (now.getTime() - day.getTime()) / HOUR + zoneOffsetHours(place.zone, now);
  let curKey: PrayerKey | null = null;
  const next = PRAYER_KEYS.find(key => {
    if (clockMinutes(times[key]) > wall * 60) return true;
    if (Number.isFinite(times[key])) curKey = key;
    return false;
  });
  const tomorrow = !next;
  const nextKey = next ?? 'fajr';
  const nextDay = tomorrow ? new Date(day.getTime() + DAY) : day;
  const nextH = next ? times[next] : prayerDay(nextDay, place, opts).fajr;
  const targetWall = nextDay.getTime() + clockMinutes(nextH) * 60000;
  const offset = zoneOffsetHours(place.zone, new Date(nextDay.getTime() + 12 * HOUR));
  const target = Number.isFinite(targetWall)
    ? targetWall - zoneOffsetHours(place.zone, new Date(targetWall - offset * HOUR)) * HOUR
    : NaN;
  const seconds = Math.max(0, Math.ceil((target - now.getTime()) / 1000));
  const countdown = Number.isFinite(seconds)
    ? [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(n => String(n).padStart(2, '0')).join(':')
    : '—';
  return { day, times, nextKey, curKey, nextH, tomorrow, countdown };
}
