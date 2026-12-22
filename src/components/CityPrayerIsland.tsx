import { livePrayer, prayerDay, cityDate } from '../lib/prayer-clock';
import { useState, useEffect, useRef, useMemo } from 'react';
import {
  fmtTime, METHODS, PRAYER_KEYS, PRAYER_LABELS,
  type MethodId, type AsrId, type PrayerKey,
} from '../lib/prayer';
import { makkahQiblaNote, qiblaBearing, qiblaDistanceKm, compassPoint } from '../lib/qibla';
import { g2h } from '../lib/hijri';
import { type Lang, pick, isRTL, hMonArr, gMonArr, hijriEra } from '../lib/data';

interface Props {
  lang: Lang;
  city: { ar: string; en: string; ur: string };
  country: { ar: string; en: string; ur: string };
  lat: number;
  lng: number;
  zone: string;
  method: MethodId;
  /** Month timetable computed at build time (src/lib/prayer-month.ts).
   *  Rendered before hydration so the table exists in the server HTML; React
   *  swaps in the live, configurable version once mounted. */
  ssr?: {
    year: number;
    /** 0-based, matching Date#getMonth. */
    month: number;
    rows: { day: number; hd: number; hm: number; isToday: boolean; dow: number;
            t: Record<string, string> }[];
  };
}

interface MonthRow { d: number; hd: number; hm: number; isToday: boolean; friday: boolean; times: string[] }

/**
 * The month's timetable, used by both the static HTML and the live island.
 * On phones (styles in PrayerCityPage.astro) all six times fit the screen: the
 * AM/PM suffix goes — the column says which prayer it is — and the Hijri month
 * name shows only where a month begins. Before, Dhuhr to Isha were off-screen.
 */
function MonthTable({ lang, rows, live }: { lang: Lang; rows: MonthRow[]; live?: boolean }) {
  return (
    <div className="ptm-wrap">
      <table className="ptm">
        <thead>
          <tr>
            <th scope="col">{pick(lang, 'اليوم', 'Day', 'دن')}</th>
            <th scope="col">{pick(lang, 'هجري', 'Hijri', 'ہجری')}</th>
            {PRAYER_KEYS.map(k => <th scope="col" key={k}>{pick(lang, PRAYER_LABELS[k].ar, PRAYER_LABELS[k].en, PRAYER_LABELS[k].ur)}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.d} className={r.isToday ? 'is-today' : r.friday ? 'is-friday' : undefined}>
              <td className="ptm-day">{r.d}{live && r.isToday && <span className="ptm-now"> {pick(lang, '· اليوم', '· today', '· آج')}</span>}</td>
              <td className="ptm-hijri">{r.hd} <span className={i === 0 || r.hd === 1 ? 'ptm-mon' : 'ptm-mon ptm-mon-rep'}>{hMonArr(lang)[r.hm - 1]}</span></td>
              {r.times.map((time, j) => {
                const [clock, suffix] = time.split(' ');
                return <td key={j}>{clock}{suffix && <span className="ptm-ap"> {suffix}</span>}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const card: React.CSSProperties = { background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', boxShadow: 'var(--shadow)' };
const selStyle: React.CSSProperties = { padding: '8px 11px', borderRadius: 10, border: '1px solid var(--border)', background: 'var(--surface2)', color: 'var(--text)', fontSize: 13.5 };

export default function CityPrayerIsland({ lang, city, country, lat, lng, zone, method: defaultMethod, ssr }: Props) {
  const rtl = isRTL(lang);
  const dateLoc = pick(lang, 'ar', 'en-US', 'ur');
  const gregLoc = pick(lang, 'ar-u-ca-gregory', 'en-US', 'ur-u-ca-gregory');
  const [mounted, setMounted] = useState(false);
  const [method, setMethod] = useState<MethodId>(defaultMethod);
  const [asr, setAsr] = useState<AsrId>('Standard');
  const [h12, setH12] = useState(true);
  const [monthShift, setMonthShift] = useState(0); // 0 = current month
  const [now, setNow] = useState(() => new Date());
  const tick = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
    try {
      const s = JSON.parse(localStorage.getItem('pt_city_settings') || '{}');
      if (s.asr) setAsr(s.asr);
      if (typeof s.h12 === 'boolean') setH12(s.h12);
    } catch {}
    tick.current = window.setInterval(() => setNow(new Date()), 1000);
    return () => { if (tick.current) clearInterval(tick.current); };
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try { localStorage.setItem('pt_city_settings', JSON.stringify({ asr, h12 })); } catch {}
  }, [asr, h12, mounted]);

  // Do not recalculate a month of solar positions on every countdown tick.
  const dayKey = mounted ? cityDate(now, zone).getTime() : null;
  const month = useMemo(() => {
    const day = new Date(dayKey ?? 0);
    const start = new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + monthShift, 1));
    const y = start.getUTCFullYear(), m = start.getUTCMonth();
    const n = dayKey === null ? 0 : new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const rows = Array.from({ length: n }, (_, i) => {
      const date = new Date(Date.UTC(y, m, i + 1));
      const t = prayerDay(date, { zone, lat, lng }, { method, asr, highLat: 'NightMiddle' });
      return { d: i + 1, t, h: g2h(date), isToday: date.getTime() === dayKey, dow: date.getUTCDay() };
    });
    return { year: y, month: m, rows };
  }, [dayKey, monthShift, zone, lat, lng, method, asr]);

  // The static summary describes the original date and default method only.
  useEffect(() => {
    const summary = document.getElementById('city-summary');
    if (summary && dayKey !== null) summary.hidden =
      summary.dataset.day !== new Date(dayKey).toISOString().slice(0, 10) ||
      method !== defaultMethod || asr !== 'Standard';
  }, [dayKey, method, defaultMethod, asr]);

  // Pre-hydration render. This is what a crawler sees and what the reader sees
  // in the first frame, so it carries the real timetable rather than a blank
  // box: the same rows, minus the controls that need a client to be useful.
  if (!mounted) {
    if (!ssr) return <div style={{ ...card, padding: 28, minHeight: 420 }} />;
    const label = `${gMonArr(lang)[ssr.month]} ${ssr.year}`;
    return (
      <section style={{ ...card, padding: '22px', marginTop: 18 }}>
        <h2 className="section-h2" style={{ margin: 0, fontSize: 18 }}>
          {pick(lang, `جدول مواقيت الصلاة لشهر ${label}`, `Prayer timetable — ${label}`, `${label} کے اوقاتِ نماز کا جدول`)}
        </h2>
        <MonthTable lang={lang} rows={ssr.rows.map(r => ({ d: r.day, hd: r.hd, hm: r.hm, isToday: r.isToday, friday: r.dow === 5, times: PRAYER_KEYS.map(k => r.t[k]) }))} />
        <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--muted)', lineHeight: 1.65 }}>
          {pick(lang,
            'المواقيت محسوبة فلكياً وقد تختلف بدقائق قليلة عن التقويم الرسمي المحلي. صفوف الجمعة مظلّلة.',
            'Times are astronomically calculated and may differ by a few minutes from official local timetables. Friday rows are highlighted.',
            'اوقات فلکی حساب سے ہیں اور مقامی سرکاری نظام الاوقات سے چند منٹ مختلف ہو سکتے ہیں۔ جمعہ کی قطاریں نمایاں ہیں۔')}
        </p>
      </section>
    );
  }

  const { times, nextH, nextKey, tomorrow, countdown, curKey } = livePrayer(now, { lat, lng, zone }, { method, asr, highLat: 'NightMiddle' });
  const plbl = (k: PrayerKey) => pick(lang, PRAYER_LABELS[k].ar, PRAYER_LABELS[k].en, PRAYER_LABELS[k].ur);
  const nextLabel = plbl(nextKey);

  // Hijri + Gregorian date (in the city's timezone)
  const hd = g2h(new Date(dayKey!));
  const hijriStr = `${hd.d} ${hMonArr(lang)[hd.m - 1]} ${hd.y} ${hijriEra(lang)}`;
  const wd = now.toLocaleDateString(dateLoc, { weekday: 'long', timeZone: zone });
  const gdate = now.toLocaleDateString(gregLoc, { day: 'numeric', month: 'long', year: 'numeric', timeZone: zone });

  // Qibla
  const bearing = qiblaBearing(lat, lng);
  const distKm = qiblaDistanceKm(lat, lng);
  const cp = bearing === null ? null : compassPoint(bearing);
  const bearingTxt = bearing === null ? '' : `${bearing.toFixed(1)}°`;

  const monthLabel = `${gMonArr(lang)[month.month]} ${month.year}`;
  const rows = month.rows;

  const cityName = pick(lang, city.ar, city.en, city.ur);
  const countryName = pick(lang, country.ar, country.en, country.ur);


  return (
    <>
      {/* ---- Today card ---- */}
      <section style={{ ...card, padding: '24px 22px', animation: 'fadeUp .5s ease' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12.5, letterSpacing: '.1em', textTransform: 'uppercase', color: 'var(--accent)', fontWeight: 700 }}>{pick(lang, 'مواقيت الصلاة اليوم', "Today's Prayer Times", 'آج کے اوقاتِ نماز')}</div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: '4px 0 0' }}>{cityName}<span style={{ fontWeight: 600, color: 'var(--muted)', fontSize: 15 }}> · {countryName}</span></h2>
            <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 4 }}>{wd}، {gdate}</div>
            <div style={{ fontSize: 13.5, color: 'var(--gold, var(--accent))', fontWeight: 700, marginTop: 2 }}>{hijriStr}</div>
          </div>
          <div style={{ background: 'var(--accent-soft)', borderRadius: 14, padding: '12px 18px', textAlign: 'center', minWidth: 170 }}>
            <div style={{ fontSize: 12.5, color: 'var(--accent)', fontWeight: 700 }}>{pick(lang, 'الصلاة القادمة', 'Next prayer', 'اگلی نماز')}{tomorrow ? pick(lang, ' (غداً)', ' (tomorrow)', ' (کل)') : ''}</div>
            <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--accent)', marginTop: 2 }}>{nextLabel} · {fmtTime(nextH % 24, h12, lang)}</div>
            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)', marginTop: 2, fontVariantNumeric: 'tabular-nums' as any }}>{countdown}</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(92px, 1fr))', gap: 8 }}>
          {PRAYER_KEYS.map(k => {
            const active = k === curKey;
            return (
              <div key={k} style={{ padding: '12px 6px', borderRadius: 12, textAlign: 'center', border: active ? '1px solid var(--accent)' : '1px solid var(--border)', background: active ? 'var(--accent-soft)' : 'var(--surface2)' }}>
                <div style={{ fontWeight: 700, fontSize: 14, color: active ? 'var(--accent)' : 'var(--muted)' }}>{plbl(k)}</div>
                <div style={{ fontWeight: 800, fontSize: 17, marginTop: 3, color: active ? 'var(--accent)' : 'var(--text)', fontVariantNumeric: 'tabular-nums' as any }}>{fmtTime(times[k], h12, lang)}</div>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginTop: 16, paddingTop: 14, borderTop: '1px solid var(--border)' }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--muted)' }}>
            {pick(lang, 'طريقة الحساب', 'Calculation method', 'حساب کا طریقہ')}
            <select value={method} onChange={e => setMethod(e.target.value as MethodId)} style={selStyle}>
              {(Object.keys(METHODS) as MethodId[]).map(m => <option key={m} value={m}>{pick(lang, METHODS[m].ar, METHODS[m].en, METHODS[m].ur)}</option>)}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--muted)' }}>
            {pick(lang, 'مذهب العصر', 'Asr method', 'عصر کا مذہب')}
            <select value={asr} onChange={e => setAsr(e.target.value as AsrId)} style={selStyle}>
              <option value="Standard">{pick(lang, 'الجمهور', 'Standard', 'جمہور')}</option>
              <option value="Hanafi">{pick(lang, 'حنفي', 'Hanafi', 'حنفی')}</option>
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12, color: 'var(--muted)' }}>
            {pick(lang, 'صيغة الوقت', 'Time format', 'وقت کی صورت')}
            <select value={h12 ? '12' : '24'} onChange={e => setH12(e.target.value === '12')} style={selStyle}>
              <option value="12">{pick(lang, '12 ساعة', '12-hour', '12 گھنٹے')}</option>
              <option value="24">{pick(lang, '24 ساعة', '24-hour', '24 گھنٹے')}</option>
            </select>
          </label>
        </div>
      </section>

      {/* ---- Qibla card ---- */}
      <section style={{ ...card, padding: '22px', marginTop: 18 }}>
        <h2 className="section-h2" style={{ margin: 0, fontSize: 18 }}>{pick(lang, `اتجاه القبلة في ${cityName}`, `Qibla direction in ${cityName}`, `${cityName} میں قبلہ کا رخ`)}</h2>
        {cp === null ? (
          <p className="section-p" style={{ marginTop: 12 }}>
            {makkahQiblaNote(lang)}{' '}
            <a href={pick(lang, '/qibla/', '/en/qibla/', '/ur/qibla/')} style={{ color: 'var(--accent)', fontWeight: 700 }}>
              {pick(lang, 'تحديد القبلة من موقعي', 'Find Qibla at my location', 'اپنے مقام سے قبلہ معلوم کریں')}
            </a>
          </p>
        ) : (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'center', marginTop: 14 }}>
            <svg viewBox="0 0 120 120" width="130" height="130" role="img" aria-label={pick(lang, `القبلة ${bearingTxt}`, `Qibla ${bearingTxt}`, `قبلہ ${bearingTxt}`)}>
              <circle cx="60" cy="60" r="56" fill="var(--surface2)" stroke="var(--border)" strokeWidth="2" />
              <circle cx="60" cy="60" r="44" fill="none" stroke="var(--border)" strokeWidth="1" strokeDasharray="2 4" />
              {pick(lang, ['ش', 'ق', 'ج', 'غ'], ['N', 'E', 'S', 'W'], ['ش', 'مش', 'ج', 'مغ']).map((c, i) => {
                const a = (i * 90 - 90) * Math.PI / 180;
                return <text key={c} x={60 + 50 * Math.cos(a)} y={60 + 50 * Math.sin(a) + 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--muted)">{c}</text>;
              })}
              <g transform={`rotate(${bearing} 60 60)`}>
                <path d="M60 18 L66 52 L60 46 L54 52 Z" fill="var(--accent)" />
                <line x1="60" y1="46" x2="60" y2="86" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
              </g>
              <circle cx="60" cy="60" r="4" fill="var(--accent)" />
              {/* The Kaaba sits where the needle points. It used to be drawn at the
                  bottom — due south — whatever the bearing. */}
              <circle cx={60 + 47 * Math.sin(bearing! * Math.PI / 180)} cy={60 - 47 * Math.cos(bearing! * Math.PI / 180)} r="10" fill="var(--accent)" />
              <text x={60 + 47 * Math.sin(bearing! * Math.PI / 180)} y={60 - 47 * Math.cos(bearing! * Math.PI / 180) + 4} textAnchor="middle" fontSize="11">🕋</text>
            </svg>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontSize: 26, fontWeight: 800, color: 'var(--accent)' }}>{bearingTxt} <span style={{ fontSize: 15, fontWeight: 700, color: 'var(--text)' }}>{pick(lang, cp.ar, cp.en, cp.ur)}</span></div>
              <p style={{ margin: '8px 0 0', fontSize: 13.5, color: 'var(--muted)', lineHeight: 1.7 }}>
                {pick(lang,
                  `اتجاه القبلة من ${cityName} هو ${bearingTxt} من الشمال الحقيقي (باتجاه عقارب الساعة)، والمسافة إلى الكعبة المشرفة نحو ${distKm.toLocaleString('ar')} كم.`,
                  `The Qibla from ${cityName} is ${bearingTxt} clockwise from true north. Distance to the Kaaba: about ${distKm.toLocaleString('en')} km.`,
                  `${cityName} سے قبلہ کا رخ حقیقی شمال سے ${bearingTxt} (گھڑی وار) ہے، اور کعبہ شریف کا فاصلہ تقریباً ${distKm.toLocaleString('ur')} کلومیٹر ہے۔`)}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* ---- Monthly timetable ---- */}
      <section style={{ ...card, padding: '22px', marginTop: 18 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', justifyContent: 'space-between' }}>
          <h2 className="section-h2" style={{ margin: 0, fontSize: 18 }}>{pick(lang, `جدول مواقيت الصلاة لشهر ${monthLabel}`, `Prayer timetable — ${monthLabel}`, `${monthLabel} کے اوقاتِ نماز کا جدول`)}</h2>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setMonthShift(s => s - 1)} aria-label={pick(lang, 'الشهر السابق', 'Previous month', 'پچھلا مہینہ')} style={{ ...selStyle, cursor: 'pointer', fontWeight: 700 }}>{rtl ? '›' : '‹'}</button>
            {monthShift !== 0 && <button onClick={() => setMonthShift(0)} style={{ ...selStyle, cursor: 'pointer', fontWeight: 700 }}>{pick(lang, 'الشهر الحالي', 'Current', 'موجودہ')}</button>}
            <button onClick={() => setMonthShift(s => s + 1)} aria-label={pick(lang, 'الشهر التالي', 'Next month', 'اگلا مہینہ')} style={{ ...selStyle, cursor: 'pointer', fontWeight: 700 }}>{rtl ? '‹' : '›'}</button>
          </div>
        </div>
        <MonthTable lang={lang} live rows={rows.map(r => ({ d: r.d, hd: r.h.d, hm: r.h.m, isToday: r.isToday, friday: r.dow === 5, times: PRAYER_KEYS.map(k => fmtTime(r.t[k], h12, lang)) }))} />
        <p style={{ margin: '12px 0 0', fontSize: 12, color: 'var(--muted)', lineHeight: 1.65 }}>
          {pick(lang,
            'المواقيت محسوبة فلكياً وقد تختلف بدقائق قليلة عن التقويم الرسمي المحلي. صفوف الجمعة مظلّلة.',
            'Times are astronomically calculated and may differ by a few minutes from official local timetables. Friday rows are highlighted.',
            'اوقات فلکی حساب سے ہیں اور مقامی سرکاری نظام الاوقات سے چند منٹ مختلف ہو سکتے ہیں۔ جمعہ کی قطاریں نمایاں ہیں۔')}
        </p>
      </section>
    </>
  );
}
