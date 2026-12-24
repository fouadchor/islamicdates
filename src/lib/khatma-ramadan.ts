// ─────────────────────────────────────────────────────────────────────────────
// ختمة رمضان: ختمة جماعية لكل جزء فيها يومه من رمضان.
//
// Same khatma, one difference: juz n belongs to day n of Ramadan. That changes
// when a claim runs out. In an ordinary khatma the clock starts when the juz is
// taken; here someone may take the juz of 17 Ramadan in early January, so the
// juz stays theirs until its own day has passed, and only then can it return to
// the group.
//
// Ramadan is 29 or 30 days and there are always 30 juz'. In a 29-day year (1448
// is one, by Umm al-Qura) juz 29 and 30 share the last day. Where the month is
// set by sighting it may start a day later or run to 30; GRACE_DAYS covers both.
//
// Pure date arithmetic, imported by the Worker and by the browser island alike.
// ─────────────────────────────────────────────────────────────────────────────
import { daysInHMonth, g2h, h2g, todayUTC } from './hijri';

const DAY = 86400000;
const RAMADAN = 9;

/** Days after a juz's own day during which its reader can still confirm it. */
export const GRACE_DAYS = 2;
/** The page and its links appear this long before Ramadan. */
const LEAD_DAYS = 60;

export interface RamadanPlan {
  /** Hijri year. */
  hy: number;
  /** 29 or 30. */
  days: number;
  /** 1 Ramadan as a UTC-midnight timestamp. */
  start: number;
}

export function ramadanPlan(hy: number): RamadanPlan {
  return { hy, days: daysInHMonth(hy, RAMADAN), start: h2g(hy, RAMADAN, 1).getTime() };
}

/** The Ramadan a new khatma is for: this year's until it ends, then the next. */
export function ramadanYear(today: Date = todayUTC()): number {
  const h = g2h(today);
  return h.m <= RAMADAN ? h.y : h.y + 1;
}

/** Day of Ramadan for juz n — the last day takes whatever is left. */
export const juzDay = (n: number, plan: RamadanPlan): number => Math.min(n, plan.days);

export const juzDate = (n: number, plan: RamadanPlan): Date =>
  new Date(plan.start + (juzDay(n, plan) - 1) * DAY);

/** When an unconfirmed juz may be taken by someone else: its day, then the grace days. */
export const juzDeadline = (n: number, plan: RamadanPlan): number =>
  juzDate(n, plan).getTime() + (1 + GRACE_DAYS) * DAY;

/**
 * Reading is confirmed from the eve of Ramadan onwards. Without this, a juz taken
 * in January could be ticked off the same minute, and a khatma "read in Ramadan"
 * would be complete before Ramadan began.
 */
export const confirmOpensAt = (plan: RamadanPlan): number => plan.start - DAY;

/** Whether links to the Ramadan khatma show today: the run-up, and Ramadan itself. */
export function ramadanSeason(today: Date = todayUTC()): boolean {
  const p = ramadanPlan(ramadanYear(today));
  const t = today.getTime();
  return t >= p.start - LEAD_DAYS * DAY && t < p.start + (p.days - 5) * DAY;
}
