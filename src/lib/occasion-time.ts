import { h2g } from './hijri';
import { pick, type Lang } from './data';

const DAY = 86400000;
export const startsAtSunset = (month: number, day: number) =>
  (month === 7 && day === 27) || (month === 8 && day === 15) ||
  (month === 9 && (day === 21 || day === 27));

// Keep links and Hijri labels keyed to the daytime date. Only the reminder,
// displayed evening and countdown move back, including across month/year boundaries.
export function occasionStart(month: number, day: number, date: Date): Date {
  return startsAtSunset(month, day) ? new Date(date.getTime() - DAY) : date;
}

export function nextOccasion(year: number, month: number, day: number, today: Date) {
  let date = h2g(year, month, day);
  if (occasionStart(month, day, date) < today) date = h2g(year + 1, month, day);
  return { date, start: occasionStart(month, day, date) };
}

export function occasionDateLabel(month: number, day: number, text: string, lang: Lang): string {
  return startsAtSunset(month, day)
    ? pick(lang, `مساء ${text}`, `Evening of ${text}`, `${text} کی شام`)
    : text;
}

export function reminderName(slug: string, name: string, lang: Lang): string {
  return slug === 'laylat-al-qadr'
    ? pick(lang, 'ليلة 27 رمضان', '27th night of Ramadan', 'رمضان کی ستائیسویں شب')
    : name;
}
