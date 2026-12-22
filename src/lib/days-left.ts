import { type LangLike, pick } from './data';

/**
 * «باقٍ …» with the Arabic counted noun in its right form: يومان for 2, أيام
 * for 3–10, يوماً for 11–99 (and by the last two digits above 100).
 * Until 22 Dec 2026 every countdown on the site read «باقٍ 48 يوم».
 */
export function daysLeftAr(n: number): string {
  if (n === 1) return 'باقٍ يوم واحد';
  if (n === 2) return 'باقٍ يومان';
  const r = n % 100;
  return `باقٍ ${n} ${r >= 3 && r <= 10 ? 'أيام' : r >= 11 ? 'يوماً' : 'يوم'}`;
}

export const daysLeft = (n: number, lang: LangLike): string =>
  pick(lang, daysLeftAr(n), n === 1 ? '1 day left' : `${n} days left`, `${n} دن باقی`);

/**
 * The same Arabic wording for the plain inline scripts (site banner, occasion
 * countdown), which re-count in the reader's browser and cannot import a module.
 */
export const DAYS_LEFT_AR_JS = `function(n){var r=n%100;return n===1?'باقٍ يوم واحد':n===2?'باقٍ يومان':'باقٍ '+n+(r>=3&&r<=10?' أيام':r>=11?' يوماً':' يوم')}`;
