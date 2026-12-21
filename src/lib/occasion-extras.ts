// What surrounds the date on the three occasion pages people search most:
// Ramadan, Eid al-Fitr and Eid al-Adha. Build-time only; every date comes from
// the same Umm al-Qura conversion (h2g) as the page's main answer.
//
// Why (Bing Webmaster Tools, 16 Nov – 14 Dec 2026): the English pages are the
// site's largest pool of unconverted impressions —
//   /en/eid-al-adha-2027/  7.0K impressions, 7 clicks, position 7.2
//   "ramadan 2027"         3.6K impressions, 5 clicks, position 7.9
//   /en/eid-al-fitr-2027/  904 impressions, 0 clicks, position 8.5
// while the Arabic twins sit at 2–4. PR #35 put the date in the English titles
// and positions did not move, so wording was not the gap. The results ranked
// above answer the whole question in one sentence — start, end and Eid — and
// then give the dates around it: the first Tarawih, Laylat al-Qadr, Arafah, the
// Days of Tashriq, and who announces the date in each country. These pages gave
// one date and a definition. This module supplies the rest, in all three
// languages, for every year the pages cover.
//
// The Rajab–Shaban season (Isra and Miraj, start of Shaban, Mid-Shaban) got the
// same treatment on 22 Dec 2026.
//
// It also holds the "the night begins the evening before" line for the
// occasions that are nights (Isra and Miraj, Mid-Shaban, Laylat al-Qadr): the
// page's date is the Hijri day, and the night people observe precedes it.

import { occasionStart, startsAtSunset } from './occasion-time';
import { h2g } from './hijri';
import { type Lang, pick, hMonArr, hijriEra, gMonArr, wdArr } from './data';
import { OCCASIONS, fmtG, fmtGShort, occBasePath, G_YEAR_START, G_YEAR_END, type OccFaq } from './occasions';

const DAY = 86400000;
const plus = (d: Date, n: number) => new Date(d.getTime() + n * DAY);

export interface KeyDate {
  label: string;
  /** Gregorian date text, already localized ("the evening of …" where it is a night). */
  when: string;
  /** Hijri date text. */
  hijri: string;
  /** Page for this date, when the site has one. */
  href?: string;
}

export interface OccExtras {
  /** One sentence that answers the whole question; shown under the date. */
  lead?: string;
  /**
   * The same answer in at most 160 characters, for the meta description (Bing
   * flags longer ones): no year on dates in the page's own year.
   */
  metaLead?: string;
  /** For occasions that are nights: when the night actually begins. */
  nightNote?: string;
  keyDatesTitle?: string;
  keyDates: KeyDate[];
  faq: OccFaq[];
}

export function occExtras(slug: string, hy: number, gYear: number, lang: Lang): OccExtras {
  const G = (d: Date) => fmtG(d, lang);
  // Weekday, day and month; the year only when it differs from the page's year.
  const GM = (d: Date) => {
    const y = d.getUTCFullYear() === gYear ? '' : ` ${d.getUTCFullYear()}`;
    return `${wdArr(lang)[d.getUTCDay()]}${lang === 'en' ? ',' : '،'} ${d.getUTCDate()} ${gMonArr(lang)[d.getUTCMonth()]}${y}`;
  };
  const era = hijriEra(lang);
  const hmon = hMonArr(lang);
  const H = (m: number, d: number | string) => `${d} ${hmon[m - 1]} ${hy} ${era}`;
  const evening = (d: Date) => pick(lang, `مساء ${G(d)}`, `Evening of ${G(d)}`, `${G(d)} کی شام`);
  // Link to another occasion's page for the Gregorian year its date falls in.
  const link = (s: string, d: Date) => {
    const y = d.getUTCFullYear();
    return y >= G_YEAR_START && y <= G_YEAR_END ? occBasePath(s, y, lang) : undefined;
  };

  const out: OccExtras = { keyDates: [], faq: [] };

  // ---- Rajab → Shaban → Ramadan ----------------------------------------------
  // The three pages of this season share their dates, so each one links to the
  // next: Isra and Miraj → start of Shaban → Mid-Shaban → Ramadan.
  function seasonRows() {
    const rajab1 = h2g(hy, 7, 1), rajab27 = h2g(hy, 7, 27);
    const sh1 = h2g(hy, 8, 1), sh13 = h2g(hy, 8, 13), sh15 = h2g(hy, 8, 15), ram1 = h2g(hy, 9, 1);
    const last = plus(ram1, -1);
    const n = Math.round((ram1.getTime() - sh1.getTime()) / DAY);
    const night = (m: number, d: number) => pick(lang, `ليلة ${H(m, d)}`, `Night of ${H(m, d)}`, `${H(m, d)} کی رات`);
    const rows = {
      rajab: { label: pick(lang, 'بداية شهر رجب', 'Rajab begins', 'ماہِ رجب کا آغاز'), when: G(rajab1), hijri: H(7, 1), href: link('start-of-rajab', rajab1) },
      israNight: { label: pick(lang, 'ليلة الإسراء والمعراج', 'Night of Isra and Miraj (Shab-e-Miraj)', 'شبِ معراج'), when: evening(plus(rajab27, -1)), hijri: night(7, 27), href: link('isra-and-miraj', rajab27) },
      israDay: { label: pick(lang, 'يوم 27 رجب', 'The day of 27 Rajab', '27 رجب کا دن'), when: G(rajab27), hijri: H(7, 27) },
      shaban: { label: pick(lang, 'أول شعبان', '1 Shaban — the month begins', 'یکم شعبان'), when: G(sh1), hijri: H(8, 1), href: link('start-of-shaban', sh1) },
      white: { label: pick(lang, 'الأيام البيض من شعبان', 'White days of Shaban', 'شعبان کے ایامِ بیض'), when: `${fmtGShort(sh13, lang)} – ${fmtGShort(sh15, lang)}`, hijri: H(8, '13–15') },
      midNight: { label: pick(lang, 'ليلة النصف من شعبان', 'Mid-Shaban night (Shab-e-Barat)', 'شبِ برات'), when: evening(plus(sh15, -1)), hijri: night(8, 15), href: link('mid-shaban', sh15) },
      midDay: { label: pick(lang, 'يوم النصف من شعبان', 'The day of 15 Shaban', '15 شعبان کا دن'), when: G(sh15), hijri: H(8, 15) },
      last: { label: pick(lang, 'آخر أيام شعبان', 'Last day of Shaban', 'شعبان کا آخری دن'), when: G(last), hijri: H(8, n) },
      ramadan: { label: pick(lang, 'أول رمضان', 'Ramadan begins', 'یکم رمضان'), when: G(ram1), hijri: H(9, 1), href: link('ramadan', ram1) },
    } satisfies Record<string, KeyDate>;
    // The same row never links to the page it is on.
    for (const r of Object.values(rows) as KeyDate[]) if (r.href === occBasePath(slug, gYear, lang)) delete r.href;
    return { rows, rajab27, sh1, sh13, sh15, ram1, last, n };
  }

  function isra() {
    const { rows, rajab27 } = seasonRows();
    const eve = plus(rajab27, -1);
    out.keyDatesTitle = pick(lang, `من رجب إلى رمضان ${hy} هـ`, `From Rajab to Ramadan ${hy} AH`, `رجب سے رمضان ${hy} ھ تک`);
    out.keyDates = [rows.rajab, rows.israNight, rows.israDay, rows.shaban, rows.midNight, rows.ramadan];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `هل الإسراء والمعراج يوم ${fmtGShort(eve, lang)} أم ${fmtGShort(rajab27, lang)}؟`, a: `الليلة تسبق نهارها في التقويم الهجري: تبدأ ليلة 27 رجب من مغرب ${G(eve)}، ونهار 27 رجب هو ${G(rajab27)}. وفي البلدان التي بدأ فيها رجب بعد أم القرى بيوم تكون الليلة مساء ${G(rajab27)}.` },
    ], [
      { q: `Is Isra and Miraj on ${fmtGShort(eve, lang)} or ${fmtGShort(rajab27, lang)}?`, a: `In the Hijri calendar the night comes before its day: the night of 27 Rajab begins at sunset on ${G(eve)}, and the day of 27 Rajab is ${G(rajab27)}. Where Rajab began a day after Umm al-Qura, as often happens in Pakistan, India and Bangladesh, Shab-e-Miraj is the evening of ${G(rajab27)}.` },
    ], [
      { q: `شبِ معراج ${fmtGShort(eve, lang)} کو ہے یا ${fmtGShort(rajab27, lang)} کو؟`, a: `ہجری تقویم میں رات اپنے دن سے پہلے آتی ہے: 27 رجب کی رات ${G(eve)} کو مغرب سے شروع ہوتی ہے اور 27 رجب کا دن ${G(rajab27)} ہے۔ جہاں رجب اُمّ القریٰ سے ایک دن بعد شروع ہوا ہو، جیسا کہ پاکستان، بھارت اور بنگلہ دیش میں اکثر ہوتا ہے، وہاں شبِ معراج ${G(rajab27)} کی شام ہے۔` },
    ]);
  }

  function midShaban() {
    const { rows, sh13, sh15, ram1 } = seasonRows();
    const eve = plus(sh15, -1);
    const left = Math.round((ram1.getTime() - sh15.getTime()) / DAY);
    out.keyDatesTitle = pick(lang, `أهم تواريخ شعبان ${hy} هـ`, `Shaban ${hy} AH key dates`, `شعبان ${hy} ھ کی اہم تاریخیں`);
    out.keyDates = [rows.shaban, rows.white, rows.midNight, rows.midDay, rows.last, rows.ramadan];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `هل ليلة النصف من شعبان ${fmtGShort(eve, lang)} أم ${fmtGShort(sh15, lang)}؟`, a: `تبدأ الليلة من مغرب ${G(eve)} وتنتهي بفجر ${G(sh15)}، ونهار النصف من شعبان هو ${G(sh15)}. وفي البلدان التي يبدأ فيها شعبان بعد أم القرى بيوم تكون الليلة مساء ${G(sh15)}.` },
      { q: `متى الأيام البيض في شعبان ${hy}؟`, a: `الأيام البيض هي 13 و14 و15 من الشهر، وتوافق في شعبان ${hy} هـ من ${G(sh13)} إلى ${G(sh15)} وفق تقويم أم القرى.` },
      { q: 'كم يبقى على رمضان بعد النصف من شعبان؟', a: `من يوم النصف ${G(sh15)} إلى أول رمضان ${G(ram1)} يبقى ${left} يوماً وفق تقويم أم القرى، وقد يزيد أو ينقص يوماً بحسب رؤية الهلال.` },
    ], [
      { q: `Is Shab-e-Barat on ${fmtGShort(eve, lang)} or ${fmtGShort(sh15, lang)}?`, a: `The night begins at sunset on ${G(eve)} and ends at dawn on ${G(sh15)}, which is the day of 15 Shaban. Where Shaban begins a day after Umm al-Qura, as often happens in Pakistan, India and Bangladesh, Shab-e-Barat is the evening of ${G(sh15)}.` },
      { q: `When are the white days of Shaban ${hy}?`, a: `The white days (Ayyam al-Bid) are the 13th, 14th and 15th of the month. In Shaban ${hy} AH they run from ${G(sh13)} to ${G(sh15)} by Umm al-Qura.` },
      { q: 'How long after Shab-e-Barat does Ramadan start?', a: `From 15 Shaban, ${G(sh15)}, there are ${left} days to the first of Ramadan on ${G(ram1)} by Umm al-Qura. Local moon sighting may change this by a day.` },
    ], [
      { q: `شبِ برات ${fmtGShort(eve, lang)} کو ہے یا ${fmtGShort(sh15, lang)} کو؟`, a: `یہ رات ${G(eve)} کو مغرب سے شروع ہو کر ${G(sh15)} کی فجر پر ختم ہوتی ہے، اور 15 شعبان کا دن ${G(sh15)} ہے۔ جہاں شعبان اُمّ القریٰ سے ایک دن بعد شروع ہو، جیسا کہ پاکستان، بھارت اور بنگلہ دیش میں اکثر ہوتا ہے، وہاں شبِ برات ${G(sh15)} کی شام ہے۔` },
      { q: `شعبان ${hy} کے ایامِ بیض کب ہیں؟`, a: `ایامِ بیض مہینے کی 13، 14 اور 15 تاریخ ہیں۔ شعبان ${hy} ھ میں اُمّ القریٰ کے مطابق یہ ${G(sh13)} سے ${G(sh15)} تک ہیں۔` },
      { q: 'شبِ برات کے کتنے دن بعد رمضان شروع ہوتا ہے؟', a: `15 شعبان، ${G(sh15)} سے یکم رمضان ${G(ram1)} تک اُمّ القریٰ کے مطابق ${left} دن ہیں۔ مقامی رؤیت سے ایک دن کا فرق ہو سکتا ہے۔` },
    ]);
  }

  function startOfShaban() {
    const { rows, sh1, sh13, sh15, ram1, last, n } = seasonRows();
    const next = plus(sh1, 1), midEve = plus(sh15, -1);
    out.lead = pick(lang,
      `وفق تقويم أم القرى يبدأ شهر شعبان ${hy} هـ يوم ${G(sh1)} وينتهي يوم ${G(last)}، أي ${n} يوماً، ويكون أول رمضان يوم ${G(ram1)}. ومن يعتمد رؤية الهلال قد يبدأ الشهر عنده يوم ${G(next)}.`,
      `By the Umm al-Qura calendar, Shaban ${hy} AH begins on ${G(sh1)} and ends on ${G(last)} — ${n} days — with Ramadan starting on ${G(ram1)}. Where the month is set by local moon sighting, it may begin on ${G(next)}.`,
      `اُمّ القریٰ تقویم کے مطابق شعبان ${hy} ھ ${G(sh1)} کو شروع اور ${G(last)} کو ختم ہوگا — یعنی ${n} دن — اور یکم رمضان ${G(ram1)} کو ہے۔ جہاں مہینہ مقامی رؤیت سے طے ہوتا ہے وہاں آغاز ${G(next)} کو ہو سکتا ہے۔`);
    out.metaLead = pick(lang,
      `أول شعبان ${hy} هـ يوم ${GM(sh1)} ${gYear} وفق تقويم أم القرى، وليلة النصف مساء ${GM(midEve)}، وأول رمضان ${GM(ram1)}.`,
      `1 Shaban ${hy} AH is ${GM(sh1)} ${gYear} by Umm al-Qura. Shab-e-Barat is the evening of ${GM(midEve)}, and Ramadan begins ${GM(ram1)}.`,
      `یکم شعبان ${hy} ھ: ${GM(sh1)} ${gYear} (اُمّ القریٰ)۔ شبِ برات ${GM(midEve)} کی شام، یکم رمضان ${GM(ram1)}۔`);
    out.keyDatesTitle = pick(lang, `أهم تواريخ شعبان ${hy} هـ`, `Shaban ${hy} AH key dates`, `شعبان ${hy} ھ کی اہم تاریخیں`);
    out.keyDates = [rows.shaban, rows.white, rows.midNight, rows.midDay, rows.last, rows.ramadan];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `كم عدد أيام شعبان ${hy}؟`, a: `شعبان ${hy} هـ ${n} يوماً في تقويم أم القرى، من ${G(sh1)} إلى ${G(last)}. وحيث يُعتمد على رؤية الهلال قد يكون الشهر 29 أو 30 يوماً.` },
      { q: `متى ليلة النصف من شعبان ${hy}؟`, a: `تبدأ من مغرب ${G(midEve)}، ونهار النصف من شعبان هو ${G(sh15)} وفق تقويم أم القرى.` },
      { q: `متى الأيام البيض في شعبان ${hy}؟`, a: `الأيام البيض هي 13 و14 و15 من الشهر، وتوافق في شعبان ${hy} هـ من ${G(sh13)} إلى ${G(sh15)}.` },
      { q: 'كم يوماً بين أول شعبان ورمضان؟', a: `بين أول شعبان وأول رمضان ${hy} هـ ${n} يوماً وفق تقويم أم القرى، وأول أيام الصيام ${G(ram1)}.` },
    ], [
      { q: `How many days are in Shaban ${hy}?`, a: `Shaban ${hy} AH has ${n} days in the Umm al-Qura calendar, from ${G(sh1)} to ${G(last)}. Where the month is set by moon sighting it may be 29 or 30 days.` },
      { q: `When is Shab-e-Barat (15 Shaban ${hy})?`, a: `The night begins at sunset on ${G(midEve)}, and the day of 15 Shaban is ${G(sh15)} by Umm al-Qura. Where Shaban begins a day later, the night is a day later too.` },
      { q: `When are the white days of Shaban ${hy}?`, a: `The white days (Ayyam al-Bid) are the 13th, 14th and 15th of the month: from ${G(sh13)} to ${G(sh15)} in Shaban ${hy} AH.` },
      { q: 'How many days from 1 Shaban to Ramadan?', a: `There are ${n} days from 1 Shaban to 1 Ramadan ${hy} AH in the Umm al-Qura calendar; the first day of fasting is ${G(ram1)}.` },
    ], [
      { q: `شعبان ${hy} کتنے دن کا ہے؟`, a: `اُمّ القریٰ تقویم میں شعبان ${hy} ھ ${n} دن کا ہے، ${G(sh1)} سے ${G(last)} تک۔ جہاں مہینہ رؤیتِ ہلال سے طے ہوتا ہے وہاں 29 یا 30 دن کا ہو سکتا ہے۔` },
      { q: `شبِ برات ${hy} کب ہے؟`, a: `یہ رات ${G(midEve)} کو مغرب سے شروع ہوتی ہے، اور 15 شعبان کا دن اُمّ القریٰ کے مطابق ${G(sh15)} ہے۔ جہاں شعبان ایک دن بعد شروع ہو وہاں یہ رات بھی ایک دن بعد ہوگی۔` },
      { q: `شعبان ${hy} کے ایامِ بیض کب ہیں؟`, a: `ایامِ بیض مہینے کی 13، 14 اور 15 تاریخ ہیں: شعبان ${hy} ھ میں ${G(sh13)} سے ${G(sh15)} تک۔` },
      { q: 'یکم شعبان سے رمضان تک کتنے دن ہیں؟', a: `اُمّ القریٰ تقویم میں یکم شعبان سے یکم رمضان ${hy} ھ تک ${n} دن ہیں؛ پہلا روزہ ${G(ram1)} کو ہے۔` },
    ]);
  }

  const event = OCCASIONS.find(o => o.slug === slug);
  if (event && startsAtSunset(event.hm, event.hd)) {
    const eve = occasionStart(event.hm, event.hd, h2g(hy, event.hm, event.hd));
    out.nightNote = pick(lang,
      `تبدأ هذه الليلة عند مغرب ${G(eve)} حسب تقويم أم القرى، وقد يختلف الموعد حسب بداية الشهر محلياً.`,
      `This night starts at sunset on ${G(eve)} by Umm al-Qura. Local moon sighting may change the date.`,
      `اُمّ القریٰ کے مطابق یہ رات ${G(eve)} کو مغرب سے شروع ہوگی۔ مقامی رؤیت کے مطابق تاریخ بدل سکتی ہے۔`);
    if (event.hm === 9) {
      out.keyDatesTitle = pick(lang, 'الليالي الوترية في العشر الأواخر', 'Odd nights in the last ten nights', 'آخری عشرے کی طاق راتیں');
      out.keyDates = [21, 23, 25, 27, 29].map(day => ({
        label: pick(lang, `ليلة ${day} رمضان`, `Night ${day} of Ramadan`, `رمضان کی ${day} ویں رات`),
        when: evening(h2g(hy, 9, day - 1)),
        hijri: pick(lang, `بعد مغرب ${H(9, day - 1)}`, `After Maghrib on ${H(9, day - 1)}`, `${H(9, day - 1)} کو مغرب کے بعد`),
      }));
    }
    if (event.hm === 7) isra();
    if (event.hm === 8) midShaban();
    return out;
  }

  if (slug === 'start-of-rajab') {
    const { rows } = seasonRows();
    out.keyDatesTitle = pick(lang, `من رجب إلى رمضان ${hy} هـ`, `From Rajab to Ramadan ${hy} AH`, `رجب سے رمضان ${hy} ھ تک`);
    out.keyDates = [rows.rajab, rows.israNight, rows.shaban, rows.midNight, rows.ramadan];
    return out;
  }

  if (slug === 'start-of-shaban') {
    startOfShaban();
    return out;
  }

  if (slug === 'ramadan') {
    const d1 = h2g(hy, 9, 1), eid = h2g(hy, 10, 1);
    const eve = plus(d1, -1), last = plus(eid, -1);
    const d20 = h2g(hy, 9, 20), d26 = h2g(hy, 9, 26);
    const n = Math.round((eid.getTime() - d1.getTime()) / DAY);
    const eidY = eid.getUTCFullYear();

    out.lead = pick(lang,
      `وفق تقويم أم القرى يبدأ رمضان ${gYear} يوم ${G(d1)} وينتهي يوم ${G(last)}، أي ${n} يوماً، ويكون عيد الفطر يوم ${G(eid)}.`,
      `By the Umm al-Qura calendar, Ramadan ${gYear} begins on ${G(d1)} and ends on ${G(last)} — ${n} days — with Eid al-Fitr on ${G(eid)}.`,
      `اُمّ القریٰ تقویم کے مطابق رمضان ${gYear} کا آغاز ${G(d1)} کو اور اختتام ${G(last)} کو ہے — یعنی ${n} دن — اور عید الفطر ${G(eid)} کو ہے۔`);
    out.metaLead = pick(lang,
      `رمضان ${gYear} يبدأ ${GM(d1)} وينتهي ${GM(last)} (${n} يوماً) وفق تقويم أم القرى، وعيد الفطر ${GM(eid)}.`,
      `Ramadan ${gYear} begins ${GM(d1)} and ends ${GM(last)} (${n} days) by Umm al-Qura. Eid al-Fitr: ${GM(eid)}.`,
      `رمضان ${gYear}: آغاز ${GM(d1)}، اختتام ${GM(last)} (${n} دن، اُمّ القریٰ)۔ عید الفطر: ${GM(eid)}۔`);
    out.keyDatesTitle = pick(lang, `أهم تواريخ رمضان ${gYear}`, `Ramadan ${gYear} key dates`, `رمضان ${gYear} کی اہم تاریخیں`);
    out.keyDates = [
      { label: pick(lang, 'أول صلاة تراويح', 'First Tarawih prayer', 'پہلی تراویح'), when: evening(eve), hijri: pick(lang, `ليلة ${H(9, 1)}`, `Night of ${H(9, 1)}`, `${H(9, 1)} کی رات`) },
      { label: pick(lang, 'أول يوم صيام', 'First day of fasting', 'پہلا روزہ'), when: G(d1), hijri: H(9, 1) },
      { label: pick(lang, 'بداية العشر الأواخر', 'Last ten nights begin', 'آخری عشرے کا آغاز'), when: evening(d20), hijri: pick(lang, `ليلة ${H(9, 21)}`, `Night of ${H(9, 21)}`, `${H(9, 21)} کی رات`), href: link('last-ten-nights-of-ramadan', h2g(hy, 9, 21)) },
      { label: pick(lang, 'ليلة السابع والعشرين', '27th night of Ramadan', 'ستائیسویں شب'), when: evening(d26), hijri: pick(lang, `ليلة ${H(9, 27)}`, `Night of ${H(9, 27)}`, `${H(9, 27)} کی رات`), href: link('laylat-al-qadr', h2g(hy, 9, 27)) },
      { label: pick(lang, 'آخر يوم صيام', 'Last day of fasting', 'آخری روزہ'), when: G(last), hijri: H(9, n) },
      { label: pick(lang, 'عيد الفطر', 'Eid al-Fitr', 'عید الفطر'), when: G(eid), hijri: `1 ${hmon[9]} ${hy} ${era}`, href: link('eid-al-fitr', eid) },
    ];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `كم عدد أيام رمضان ${gYear}؟`, a: `رمضان ${hy} هـ ${n} يوماً في تقويم أم القرى، من ${G(d1)} إلى ${G(last)}. وفي الدول التي تعتمد رؤية الهلال قد يكون الشهر 29 أو 30 يوماً.` },
      { q: `متى أول صلاة تراويح وأول يوم صيام في رمضان ${gYear}؟`, a: `تبدأ صلاة التراويح مساء ${G(eve)}، أي ليلة أول رمضان، ويكون أول سحور وأول يوم صيام ${G(d1)}.` },
      { q: `متى ليلة القدر في رمضان ${gYear}؟`, a: `تُلتمس ليلة القدر في الليالي الوتر من العشر الأواخر التي تبدأ من غروب شمس ${G(d20)}، وليلة السابع والعشرين تبدأ من غروب شمس ${G(d26)}.` },
      { q: `متى عيد الفطر ${eidY}؟`, a: `عيد الفطر يوم ${G(eid)} الموافق 1 شوال ${hy} هـ، وهو اليوم التالي لآخر أيام رمضان.` },
    ], [
      { q: `How many days is Ramadan ${gYear}?`, a: `Ramadan ${hy} AH has ${n} days in the Umm al-Qura calendar, from ${G(d1)} to ${G(last)}. Where the month is set by moon sighting it may be 29 or 30 days.` },
      { q: `When is the first Tarawih and the first fast of Ramadan ${gYear}?`, a: `Tarawih begins on the evening of ${G(eve)}, the night before the first fast. The first suhoor (sehri) and the first day of fasting are on ${G(d1)}.` },
      { q: `When is Laylat al-Qadr in Ramadan ${gYear}?`, a: `Laylat al-Qadr is sought on the odd nights of the last ten, which begin at sunset on ${G(d20)}. The 27th night begins at sunset on ${G(d26)}.` },
      { q: `When is Eid al-Fitr ${eidY}?`, a: `Eid al-Fitr is on ${G(eid)} (1 Shawwal ${hy} AH), the day after Ramadan ends.` },
    ], [
      { q: `رمضان ${gYear} کتنے دن کا ہے؟`, a: `اُمّ القریٰ تقویم میں رمضان ${hy} ھ ${n} دن کا ہے، ${G(d1)} سے ${G(last)} تک۔ جہاں مہینہ رؤیتِ ہلال سے طے ہوتا ہے وہاں یہ 29 یا 30 دن کا ہو سکتا ہے۔` },
      { q: `رمضان ${gYear} کی پہلی تراویح اور پہلا روزہ کب ہے؟`, a: `تراویح ${G(eve)} کی شام سے شروع ہوتی ہے، یعنی پہلے روزے سے پہلی رات۔ پہلی سحری اور پہلا روزہ ${G(d1)} کو ہے۔` },
      { q: `رمضان ${gYear} میں شبِ قدر کب ہے؟`, a: `شبِ قدر آخری عشرے کی طاق راتوں میں تلاش کی جاتی ہے، جو ${G(d20)} کو غروبِ آفتاب سے شروع ہوتا ہے۔ ستائیسویں شب ${G(d26)} کو غروبِ آفتاب سے شروع ہوتی ہے۔` },
      { q: `عید الفطر ${eidY} کب ہے؟`, a: `عید الفطر ${G(eid)} کو ہے (1 شوال ${hy} ھ)، رمضان کے اختتام کے اگلے دن۔` },
    ]);
    return out;
  }

  if (slug === 'eid-al-fitr') {
    const eid = h2g(hy, 10, 1), d1 = h2g(hy, 9, 1);
    const last = plus(eid, -1), second = plus(eid, 1);
    const n = Math.round((eid.getTime() - d1.getTime()) / DAY);
    const ramY = d1.getUTCFullYear();

    out.lead = pick(lang,
      `وفق تقويم أم القرى يوافق عيد الفطر ${gYear} يوم ${G(eid)} (1 شوال ${hy} هـ)، وهو اليوم التالي لآخر أيام رمضان ${G(last)}.`,
      `By the Umm al-Qura calendar, Eid al-Fitr ${gYear} is on ${G(eid)} (1 Shawwal ${hy} AH), the day after Ramadan ends on ${G(last)}.`,
      `اُمّ القریٰ تقویم کے مطابق عید الفطر ${gYear} ${G(eid)} کو ہے (1 شوال ${hy} ھ)، یعنی ${G(last)} کو رمضان ختم ہونے کے اگلے دن۔`);
    out.metaLead = pick(lang,
      `عيد الفطر ${gYear} يوم ${GM(eid)} (1 شوال ${hy} هـ) وفق تقويم أم القرى، وآخر أيام رمضان ${GM(last)}.`,
      `Eid al-Fitr ${gYear} is on ${GM(eid)} (1 Shawwal ${hy} AH) by Umm al-Qura. The last day of Ramadan is ${GM(last)}.`,
      `عید الفطر ${gYear}: ${GM(eid)} (1 شوال ${hy} ھ، اُمّ القریٰ)۔ رمضان کا آخری دن: ${GM(last)}۔`);
    out.keyDatesTitle = pick(lang, `أهم تواريخ عيد الفطر ${gYear}`, `Eid al-Fitr ${gYear} key dates`, `عید الفطر ${gYear} کی اہم تاریخیں`);
    out.keyDates = [
      { label: pick(lang, 'آخر أيام رمضان', 'Last day of Ramadan', 'رمضان کا آخری دن'), when: G(last), hijri: H(9, n), href: link('ramadan', d1) },
      { label: pick(lang, 'ليلة العيد وبدء التكبير', 'Eid night (Chand Raat) — takbir begins', 'چاند رات — تکبیرات کا آغاز'), when: evening(last), hijri: pick(lang, `ليلة ${H(10, 1)}`, `Night of ${H(10, 1)}`, `${H(10, 1)} کی رات`) },
      { label: pick(lang, 'عيد الفطر وصلاة العيد', 'Eid al-Fitr — Eid prayer', 'عید الفطر — نمازِ عید'), when: G(eid), hijri: H(10, 1) },
      { label: pick(lang, 'بداية صيام الست من شوال', 'Six days of Shawwal may begin', 'شوال کے چھ روزوں کا آغاز'), when: G(second), hijri: H(10, 2), href: link('six-days-of-shawwal', second) },
    ];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `متى ينتهي رمضان ${ramY}؟`, a: `آخر أيام رمضان ${hy} هـ هو ${G(last)} وفق تقويم أم القرى، بعد ${n} يوماً من الصيام، وعيد الفطر في اليوم التالي.` },
      { q: `متى ليلة العيد وتكبيرات عيد الفطر ${gYear}؟`, a: `ليلة العيد هي مساء ${G(last)}، ويبدأ التكبير من غروب الشمس إلى صلاة العيد.` },
      { q: 'متى تُخرَج زكاة الفطر؟', a: `قبل صلاة العيد صباح ${G(eid)}، ويجوز إخراجها قبل العيد بيوم أو يومين لتصل إلى مستحقيها في وقتها.` },
      { q: 'متى يبدأ صيام الست من شوال؟', a: `من ثاني أيام شوال، ${G(second)}، إذ يحرم صيام يوم العيد، ويمتد وقتها إلى آخر الشهر.` },
    ], [
      { q: `When does Ramadan ${ramY} end?`, a: `The last day of Ramadan ${hy} AH is ${G(last)} in the Umm al-Qura calendar, after ${n} days of fasting. Eid al-Fitr is the next day.` },
      { q: `When is Chand Raat ${gYear}?`, a: `Chand Raat, the night before Eid, is the evening of ${G(last)}; the Eid takbir begins at sunset and continues until the Eid prayer.` },
      { q: 'When should Zakat al-Fitr (Fitrana) be paid?', a: `Before the Eid prayer on the morning of ${G(eid)}. It may be given a day or two earlier so that it reaches those in need in time for Eid.` },
      { q: 'When can the six days of Shawwal be fasted?', a: `From 2 Shawwal, ${G(second)} — fasting on Eid day itself is not permitted — until the end of Shawwal.` },
    ], [
      { q: `رمضان ${ramY} کب ختم ہوگا؟`, a: `اُمّ القریٰ تقویم کے مطابق رمضان ${hy} ھ کا آخری دن ${G(last)} ہے، ${n} روزوں کے بعد۔ عید الفطر اگلے دن ہے۔` },
      { q: `چاند رات ${gYear} کب ہے؟`, a: `چاند رات، یعنی عید سے پہلی رات، ${G(last)} کی شام ہے؛ تکبیرات غروبِ آفتاب سے شروع ہو کر نمازِ عید تک جاری رہتی ہیں۔` },
      { q: 'صدقۂ فطر (فطرانہ) کب ادا کیا جائے؟', a: `${G(eid)} کی صبح نمازِ عید سے پہلے۔ ایک دو دن پہلے بھی دیا جا سکتا ہے تاکہ مستحقین تک عید سے پہلے پہنچ جائے۔` },
      { q: 'شوال کے چھ روزے کب سے رکھے جا سکتے ہیں؟', a: `2 شوال، ${G(second)} سے — عید کے دن روزہ جائز نہیں — شوال کے آخر تک۔` },
    ]);
    return out;
  }

  if (slug === 'eid-al-adha') {
    const dh1 = h2g(hy, 12, 1), d8 = h2g(hy, 12, 8), d9 = h2g(hy, 12, 9), d10 = h2g(hy, 12, 10);
    const d11 = plus(d10, 1), d13 = plus(d10, 3);
    const tashriq = `${fmtGShort(d11, lang)} – ${fmtGShort(d13, lang)}`;

    out.lead = pick(lang,
      `وفق تقويم أم القرى يوافق عيد الأضحى ${gYear} يوم ${G(d10)} (10 ذو الحجة ${hy} هـ)، بعد يوم عرفة ${G(d9)}، وتليه أيام التشريق حتى ${G(d13)}.`,
      `By the Umm al-Qura calendar, Eid al-Adha ${gYear} is on ${G(d10)} (10 Dhul Hijjah ${hy} AH), the day after the Day of Arafah on ${G(d9)}; the Days of Tashriq follow until ${G(d13)}.`,
      `اُمّ القریٰ تقویم کے مطابق عید الاضحیٰ ${gYear} ${G(d10)} کو ہے (10 ذوالحجہ ${hy} ھ)، یعنی ${G(d9)} کو یومِ عرفہ کے اگلے دن؛ اس کے بعد ایامِ تشریق ${G(d13)} تک ہیں۔`);
    out.metaLead = pick(lang,
      `عيد الأضحى ${gYear} يوم ${GM(d10)} (10 ذو الحجة ${hy} هـ) وفق تقويم أم القرى، ويوم عرفة ${GM(d9)}.`,
      `Eid al-Adha ${gYear} is on ${GM(d10)} (10 Dhul Hijjah ${hy} AH) by Umm al-Qura. The Day of Arafah is ${GM(d9)}.`,
      `عید الاضحیٰ ${gYear}: ${GM(d10)} (10 ذوالحجہ ${hy} ھ، اُمّ القریٰ)۔ یومِ عرفہ: ${GM(d9)}۔`);
    out.keyDatesTitle = pick(lang, `أهم تواريخ عيد الأضحى والحج ${gYear}`, `Eid al-Adha and Hajj ${gYear} key dates`, `عید الاضحیٰ اور حج ${gYear} کی اہم تاریخیں`);
    out.keyDates = [
      { label: pick(lang, 'بداية العشر الأوائل من ذي الحجة', 'First ten days of Dhul Hijjah begin', 'ذوالحجہ کے پہلے عشرے کا آغاز'), when: G(dh1), hijri: H(12, 1), href: link('ten-days-of-dhul-hijjah', dh1) },
      { label: pick(lang, 'يوم التروية وبداية مناسك الحج', 'Day of Tarwiyah — Hajj begins', 'یومِ ترویہ — حج کا آغاز'), when: G(d8), hijri: H(12, 8), href: link('day-of-tarwiyah', d8) },
      { label: pick(lang, 'يوم عرفة', 'Day of Arafah', 'یومِ عرفہ'), when: G(d9), hijri: H(12, 9), href: link('day-of-arafah', d9) },
      { label: pick(lang, 'عيد الأضحى (يوم النحر)', 'Eid al-Adha — Day of Sacrifice', 'عید الاضحیٰ (یومِ نحر)'), when: G(d10), hijri: H(12, 10) },
      { label: pick(lang, 'أيام التشريق', 'Days of Tashriq', 'ایامِ تشریق'), when: tashriq, hijri: H(12, '11–13'), href: link('days-of-tashriq', d11) },
    ];
    out.faq = pick<OccFaq[]>(lang, [
      { q: `متى يوم عرفة ${d9.getUTCFullYear()}؟`, a: `يوم عرفة يوافق ${G(d9)} (9 ذو الحجة ${hy} هـ)، وهو اليوم السابق لعيد الأضحى، ويُستحب صيامه لغير الحاج.` },
      { q: `كم يوماً عيد الأضحى ${gYear}؟`, a: `عيد الأضحى يوم ${G(d10)}، وتليه أيام التشريق الثلاثة من ${fmtGShort(d11, lang)} إلى ${fmtGShort(d13, lang)}، فأيام النحر أربعة. أما الإجازة الرسمية فتختلف من دولة إلى أخرى.` },
      { q: `متى يبدأ شهر ذي الحجة ${hy}؟`, a: `غرّة ذي الحجة ${hy} هـ توافق ${G(dh1)} وفق تقويم أم القرى، وبها تبدأ العشر الأوائل من ذي الحجة.` },
      { q: `متى الحج ${gYear}؟`, a: `تبدأ مناسك الحج يوم التروية ${G(d8)} (8 ذو الحجة) وتنتهي ${G(d13)} (13 ذو الحجة)، والوقوف بعرفة يوم ${G(d9)}.` },
    ], [
      { q: `When is the Day of Arafah ${d9.getUTCFullYear()}?`, a: `The Day of Arafah is on ${G(d9)} (9 Dhul Hijjah ${hy} AH), the day before Eid al-Adha. Fasting it is recommended for those not performing Hajj.` },
      { q: `How many days is Eid al-Adha ${gYear}?`, a: `Eid al-Adha is ${G(d10)}, and the three Days of Tashriq follow from ${fmtGShort(d11, lang)} to ${fmtGShort(d13, lang)} — four days in which the sacrifice may be offered. Public holidays differ from country to country.` },
      { q: `When does Dhul Hijjah ${hy} start?`, a: `1 Dhul Hijjah ${hy} AH is ${G(dh1)} in the Umm al-Qura calendar, which opens the first ten days of Dhul Hijjah.` },
      { q: `When is Hajj ${gYear}?`, a: `The Hajj rites run from the Day of Tarwiyah on ${G(d8)} (8 Dhul Hijjah) to ${G(d13)} (13 Dhul Hijjah), with the standing at Arafah on ${G(d9)}.` },
    ], [
      { q: `یومِ عرفہ ${d9.getUTCFullYear()} کب ہے؟`, a: `یومِ عرفہ ${G(d9)} کو ہے (9 ذوالحجہ ${hy} ھ)، عید الاضحیٰ سے ایک دن پہلے۔ جو حج نہ کر رہے ہوں ان کے لیے اس دن کا روزہ مستحب ہے۔` },
      { q: `عید الاضحیٰ ${gYear} کتنے دن کی ہے؟`, a: `عید الاضحیٰ ${G(d10)} کو ہے، اور اس کے بعد ایامِ تشریق کے تین دن ${fmtGShort(d11, lang)} سے ${fmtGShort(d13, lang)} تک ہیں — یعنی قربانی کے چار دن۔ سرکاری چھٹیاں ہر ملک میں مختلف ہیں۔` },
      { q: `ذوالحجہ ${hy} کب شروع ہوگا؟`, a: `اُمّ القریٰ تقویم کے مطابق یکم ذوالحجہ ${hy} ھ ${G(dh1)} کو ہے، جس سے ذوالحجہ کا پہلا عشرہ شروع ہوتا ہے۔` },
      { q: `حج ${gYear} کب ہے؟`, a: `مناسکِ حج یومِ ترویہ ${G(d8)} (8 ذوالحجہ) سے ${G(d13)} (13 ذوالحجہ) تک ہیں، اور وقوفِ عرفات ${G(d9)} کو ہے۔` },
    ]);
    return out;
  }

  return out;
}
