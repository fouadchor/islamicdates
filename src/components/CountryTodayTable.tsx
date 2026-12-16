// Today's prayer times for every city of one country, as a table.
//
// The rows arrive already computed (at build time) so the table is in the
// server HTML — that is the version Bing and Copilot read. Once mounted, the
// same rows are recomputed for the visitor's "now": the site is rebuilt twice a
// day, so a page opened shortly after local midnight may still carry
// yesterday's rows, and a prayer timetable must never show the wrong day to a
// person standing in front of it.
import { useEffect, useState } from 'react';
import { PRAYER_LABELS } from '../lib/prayer';
import { g2h } from '../lib/hijri';
import { type Lang, pick, isRTL, hMonArr, gMonArr, wdArr, hijriEra } from '../lib/data';
import { todayTimes, TODAY_KEYS, type TodayPlace, type TodayKey } from '../lib/prayer-today';

export interface CountryTodayRow extends TodayPlace {
  name: string;
  href: string;
  key: string;
  t: Record<TodayKey, string>;
}

interface Props {
  lang: Lang;
  countryName: string;
  rows: CountryTodayRow[];
}

/** "الأربعاء 16 ديسمبر 2026 · 7 رجب 1448 هـ" from a YYYY-MM-DD key. */
export function dateLabel(key: string, lang: Lang): string {
  const [y, m, d] = key.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  const h = g2h(utc);
  const sep = lang === 'en' ? ', ' : '، ';
  return `${wdArr(lang)[utc.getUTCDay()]}${sep}${d} ${gMonArr(lang)[m - 1]} ${y} · ${h.d} ${hMonArr(lang)[h.m - 1]} ${h.y} ${hijriEra(lang)}`;
}

export default function CountryTodayTable({ lang, countryName, rows: ssrRows }: Props) {
  const rtl = isRTL(lang);
  const [rows, setRows] = useState(ssrRows);

  useEffect(() => {
    const refresh = () => {
      const now = new Date();
      const next = ssrRows.map(r => {
        const live = todayTimes(r, now);
        return { ...r, key: live.key, t: live.t };
      });
      // A static country summary or FAQ may still describe yesterday.
      const changed = next.some((r, i) => r.key !== ssrRows[i].key);
      document.querySelectorAll<HTMLElement>('[data-prayer-day]').forEach(el => { el.hidden = changed; });
      setRows(prev => next.some((r, i) => r.key !== prev[i].key) ? next : prev);
    };
    refresh();
    const id = window.setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [ssrRows]);

  const th: React.CSSProperties = { padding: '9px 10px', fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', whiteSpace: 'nowrap', textAlign: rtl ? 'right' : 'left' };
  const td: React.CSSProperties = { padding: '10px 10px', fontSize: 14, whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' as any };

  return (
    <section className="card section-card">
      <h2 className="section-h2">
        {pick(lang, `مواقيت الصلاة اليوم في مدن ${countryName}`, `Today's prayer times in ${countryName}, city by city`, `${countryName} کے شہروں میں آج کے اوقاتِ نماز`)}
      </h2>
      <p className="section-p" style={{ fontSize: 14 }}>{dateLabel(rows[0].key, lang)}</p>
      <div className="ctt-wrap" style={{ overflowX: 'auto', marginTop: 14, borderRadius: 12, border: '1px solid var(--border)' }}>
        <table className="ctt" style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: 'var(--surface2)', borderBottom: '1px solid var(--border)' }}>
              <th scope="col" style={th}>{pick(lang, 'المدينة', 'City', 'شہر')}</th>
              {TODAY_KEYS.map(k => <th scope="col" key={k} style={th}>{pick(lang, PRAYER_LABELS[k].ar, PRAYER_LABELS[k].en, PRAYER_LABELS[k].ur)}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.href} style={{ borderBottom: i === rows.length - 1 ? 'none' : '1px solid var(--border)' }}>
                <th scope="row" style={{ ...td, textAlign: rtl ? 'right' : 'left', fontWeight: 700 }}>
                  <a href={r.href} style={{ color: 'var(--accent)', textDecoration: 'none' }}>{r.name}</a>
                  {r.key !== rows[0].key && <small style={{ display: 'block' }}>{r.key}</small>}
                </th>
                {TODAY_KEYS.map(k => <td key={k} style={td}>{r.t[k]}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.7 }}>
        {pick(lang,
          'اضغط اسم المدينة لعرض الجدول الشهري الكامل والعدّ التنازلي للصلاة القادمة واتجاه القبلة. التوقيت بنظام 24 ساعة وبالتوقيت المحلي لكل مدينة.',
          'Tap a city for its full monthly timetable, a countdown to the next prayer and the Qibla direction. Times are 24-hour, in each city’s local time.',
          'مکمل ماہانہ جدول، اگلی نماز کی الٹی گنتی اور قبلہ کے رخ کے لیے شہر کے نام پر کلک کریں۔ اوقات 24 گھنٹے کے نظام اور ہر شہر کے مقامی وقت میں ہیں۔')}
      </p>
    </section>
  );
}
