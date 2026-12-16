// Today's prayer times for one place, as plain "HH:MM" strings.
//
// Used in two places that must agree to the minute:
//   - at build time, so the country pages (and the first sentence and meta
//     description of the city pages) carry today's actual times in the HTML;
//   - in the browser, where CountryTodayTable recomputes the same rows for the
//     visitor's "now", in case the page was built before midnight.
//
// Why the times are in the HTML at all (Bing Webmaster Tools, 16 Nov – 14 Dec
// 2026): the country pages are the site's largest evergreen group on Bing —
// Egypt 2.2K impressions at position 7.9, Tunisia 7.1, Jordan 7.7, Palestine
// 7.6, Saudi Arabia 7.3 — and until now they were an intro paragraph and a grid
// of links. The results ranked above them answer the query in the snippet
// itself ("مواقيت الصلاة في القاهرة اليوم: الفجر 5:05، …"). A page with no times
// on it cannot do that.
//
// Deliberately free of any import from ./cities (the whole city dataset) so the
// island that uses it stays small.

import { computePrayerTimes, type MethodId } from './prayer';
import { zoneOffsetHours } from './qibla';

export interface TodayPlace { lat: number; lng: number; zone: string; method: MethodId }

export const TODAY_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
export type TodayKey = typeof TODAY_KEYS[number];

export interface TodayTimes {
  /** YYYY-MM-DD — the date these times are for, in the place's own timezone. */
  key: string;
  /** "HH:MM", 24-hour, local to the place. */
  t: Record<TodayKey, string>;
  /** Minutes after local midnight, for comparisons (earliest / latest, day length). */
  min: Record<TodayKey, number>;
}

/** YYYY-MM-DD of an instant as observed in a given IANA zone. */
export function ymdInZone(instant: Date, zone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(instant);
  } catch {
    return instant.toISOString().slice(0, 10);
  }
}

const toMin = (t: number): number => {
  if (!isFinite(t)) return NaN;
  const m = Math.round(t * 60);
  return ((m % 1440) + 1440) % 1440;
};
const fmt = (m: number): string =>
  isNaN(m) ? '—' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/**
 * Prayer times for "today" in the place's own timezone — the same computation,
 * options and rounding as buildPrayerMonth (src/lib/prayer-month.ts), so a
 * city's row here matches the highlighted row of its own monthly table.
 */
export function todayTimes(p: TodayPlace, now: Date = new Date()): TodayTimes {
  const key = ymdInZone(now, p.zone);
  const [y, m, d] = key.split('-').map(Number);
  // Local (not UTC) date: computePrayerTimes reads Y/M/D off the local fields.
  const date = new Date(y, m - 1, d);
  const offset = zoneOffsetHours(p.zone, date);
  const raw = computePrayerTimes(date, p.lat, p.lng, offset, { method: p.method, asr: 'Standard', highLat: 'NightMiddle' });
  const min = {} as Record<TodayKey, number>;
  const t = {} as Record<TodayKey, string>;
  for (const k of TODAY_KEYS) { min[k] = toMin(raw[k]); t[k] = fmt(min[k]); }
  return { key, t, min };
}

/** Arabic counted noun: 1 → one, 2 → two, 3–10 → "n few", 11+ → "n many". */
export function arCount(n: number, f: { one: string; two: string; few: string; many: string }): string {
  if (n === 1) return f.one;
  if (n === 2) return f.two;
  const r = n % 100;
  return r >= 3 && r <= 10 ? `${n} ${f.few}` : `${n} ${f.many}`;
}
export const arMinutes = (n: number) => arCount(n, { one: 'دقيقة واحدة', two: 'دقيقتين', few: 'دقائق', many: 'دقيقة' });
export const arHours   = (n: number) => arCount(n, { one: 'ساعة واحدة', two: 'ساعتين', few: 'ساعات', many: 'ساعة' });
export const arCities  = (n: number) => arCount(n, { one: 'مدينة واحدة', two: 'مدينتين', few: 'مدن', many: 'مدينة' });

/** A length of time in words: "10 h 23 min" / "10 ساعات و23 دقيقة" / "10 گھنٹے 23 منٹ". */
export function fmtSpanMinutes(minutes: number, lang: 'ar' | 'en' | 'ur'): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (lang === 'en') return m ? `${h} h ${m} min` : `${h} h`;
  if (lang === 'ur') return m ? `${h} گھنٹے ${m} منٹ` : `${h} گھنٹے`;
  if (!h) return arMinutes(m);
  return m ? `${arHours(h)} و${arMinutes(m)}` : arHours(h);
}
