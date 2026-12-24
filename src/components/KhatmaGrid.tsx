import { useCallback, useEffect, useRef, useState } from 'react';
import type { Lang } from '../lib/data';
import { juzInfo, juzReadHref, num } from '../lib/khatma-juz';
import { fill, type ErrCode, type GridT } from '../lib/khatma-i18n';
import { confirmOpensAt, type RamadanPlan } from '../lib/khatma-ramadan';
import type { RamGridT } from '../lib/khatma-ramadan-i18n';
import { calendarFile } from '../lib/calendar-file';
import { track } from '../lib/track';

type PartStatus = 'free' | 'held' | 'done';

interface PartView {
  n: number;
  status: PartStatus;
  reader: string | null;
  expiresAt: number | null;
  mine: boolean;
}
interface KhatmaView {
  slug: string;
  title: string;
  holdHours: number;
  createdAt: number;
  completedAt: number | null;
  parts: PartView[];
  done: number;
  held: number;
  free: number;
  ramadan: RamadanPlan | null;
}

// Inline icons — no icon font, no request. `currentColor`, so each takes its
// button's text colour.
const ico = (d: string, size = 16) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2.2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={d} />
  </svg>
);
const I_CHECK = 'M20 6 9 17l-5-5';
const I_LINK = 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71';
const I_SHARE = 'M18 8a3 3 0 1 0-2.83-4M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm12 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM8.6 13.5l6.8 4M15.4 6.5l-6.8 4';
const I_BOOK = 'M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2zM22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z';
const I_UNDO = 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11';
const WhatsAppLogo = () => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true" focusable="false">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.074-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51l-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
  </svg>
);

const TOKEN_KEY = 'idk.khatma.token';
const NAME_KEY = 'idk.khatma.name';

/**
 * رمز القارئ: عشوائي، يبقى في متصفحه وحده، ولا يُرسَل لأي متصفح آخر.
 * هو ما يسمح له بتأكيد جزئه أو إرجاعه بلا حساب ولا بريد.
 */
function readerToken(): string {
  try {
    const cur = localStorage.getItem(TOKEN_KEY);
    if (cur) return cur;
    const t = crypto.randomUUID().replace(/-/g, '');
    localStorage.setItem(TOKEN_KEY, t);
    return t;
  } catch {
    // Private mode or storage blocked: a per-session token still lets this
    // visitor finish what they started, it just will not survive a reload.
    return crypto.randomUUID().replace(/-/g, '');
  }
}

const remember = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* storage blocked — not worth interrupting the reader over */
  }
};
const recall = (k: string) => {
  try {
    return localStorage.getItem(k) ?? '';
  } catch {
    return '';
  }
};

export interface KhatmaGridProps {
  initial: KhatmaView;
  lang: Lang;
  t: GridT;
  /** «يومان» / «a month» — تُحسب على الخادم حيث الصياغة اللغوية متاحة. */
  holdLabel: string;
  /** جذر الميزة في هذه اللغة، لروابط «ختمة جديدة». */
  base: string;
  /**
   * The canonical address of this khatma, built on the server. Shared instead of
   * location.href, which can carry the creator-only `?new=1` and tracking
   * parameters (fbclid) to everyone the link is sent to.
   */
  shareUrl: string;
  /** Ramadan khatma only: the day of each juz, and the wording that goes with it. */
  ram?: RamGridT;
}

export default function KhatmaGrid({ initial, lang, t, holdLabel, base, shareUrl, ram }: KhatmaGridProps) {
  const [k, setK] = useState<KhatmaView>(initial);
  const [busy, setBusy] = useState<number | null>(null);
  const [err, setErr] = useState<string>('');
  // Where the error belongs on screen: inside the open sheet, inside the card of
  // the juz it is about, or at the top. On a phone the grid runs for several
  // screens, so an error printed above it is an error nobody sees.
  const [errAt, setErrAt] = useState<'sheet' | number | null>(null);
  // The visible part of the screen while the sheet is open — it shrinks when the
  // on-screen keyboard comes up, and the sheet has to stay inside it.
  const [vv, setVv] = useState<{ top: number; height: number } | null>(null);
  const [picking, setPicking] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [copied, setCopied] = useState(false);
  // Web Share opens the phone's own share sheet — the only way a web page can
  // hand a link to Instagram, Telegram or Messages. Detected after mount so the
  // server render and the first client render agree.
  const [canShare, setCanShare] = useState(false);
  const [justDone, setJustDone] = useState(false);
  // The visitor's own clock, read after mount: the server cannot know their day,
  // and guessing would make the first client render disagree with the HTML.
  const [now, setNow] = useState<number | null>(null);
  const token = useRef<string>('');
  const nameInput = useRef<HTMLInputElement>(null);
  const sheetActions = useRef<HTMLDivElement>(null);
  const shareBox = useRef<HTMLDivElement>(null);

  const N = useCallback((v: number) => num(v, lang), [lang]);
  /** «الجزء الأول (١)» */
  const label = (n: number) => fill(t.juzLabel, { ord: t.ordinals[n - 1] ?? '', n: N(n) });

  const refresh = useCallback(async () => {
    try {
      const r = await fetch(`/api/khatma/${initial.slug}?token=${encodeURIComponent(token.current)}`, {
        headers: { accept: 'application/json' },
      });
      const j = await r.json();
      if (j?.ok) setK(j.khatma);
    } catch {
      /* offline or a blip — the page keeps showing what it last knew */
    }
  }, [initial.slug]);

  useEffect(() => {
    setNow(Date.now());
    setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function');
    token.current = readerToken();
    setName(recall(NAME_KEY));
    // The server rendered this page without knowing who is looking at it, so the
    // "mine" flags are all false until we re-ask with this browser's token.
    void refresh();
  }, [refresh]);

  // Other readers are claiming parts while this page is open; re-read when the
  // tab is in front, and stop entirely when it is not.
  useEffect(() => {
    let id: number | undefined;
    const tick = () => {
      if (document.visibilityState !== 'visible') return;
      setNow(Date.now());
      void refresh();
    };
    id = window.setInterval(tick, 30_000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      if (id) window.clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh]);

  const act = useCallback(
    async (part: number, action: 'claim' | 'complete' | 'release', readerName = '') => {
      setBusy(part);
      setErr('');
      setErrAt(null);
      setJustDone(false);
      try {
        const r = await fetch(`/api/khatma/${initial.slug}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ action, part, token: token.current, name: readerName }),
        });
        const j = await r.json();
        if (j?.ok) {
          setK(j.khatma);
          setPicking(null);
          if (action === 'complete') {
            setJustDone(true);
            // The thanks — and the share buttons that finish the khatma — sit above
            // the grid; a reader who just confirmed juz 20 on a phone is far below.
            window.setTimeout(() => {
              const el = shareBox.current;
              if (!el) return;
              const b = el.getBoundingClientRect();
              if (b.top < 0 || b.bottom > window.innerHeight) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }, 60);
          }
          track(`khatma_${action}`, { part, lang });
        } else {
          const code = (j?.code ?? 'generic') as ErrCode;
          setErr(t.err[code] ?? t.err.generic);
          setErrAt(action === 'claim' ? 'sheet' : part);
          window.setTimeout(() => document.querySelector('.kh-err-cell, .kh-err-sheet')?.scrollIntoView({ block: 'nearest' }), 30);
          void refresh();
        }
      } catch {
        setErr(t.err.network);
        setErrAt(action === 'claim' ? 'sheet' : part);
      } finally {
        setBusy(null);
      }
    },
    [initial.slug, refresh, t, lang],
  );

  const confirmClaim = () => {
    if (picking === null || busy !== null) return;
    if (k.parts[picking - 1]?.status !== 'free') return;
    const n = name.trim();
    if (n) remember(NAME_KEY, n);
    void act(picking, 'claim', n);
  };

  /** «يومان تقريباً» — مهلة مفهومة بلا ساعة رقمية تُقلق القارئ. */
  const untilText = (ms: number): string => {
    if (ms <= 0) return t.tExpired;
    const h = Math.floor(ms / 3600_000);
    const d = Math.floor(h / 24);
    // Arabic: 1, 2, 3–10 and 11+ each take their own form; the others need one.
    const form = (n: number, one: string, few: string, two?: string, many?: string) =>
      n === 1 ? one : n === 2 && two ? two : n > 10 && many ? fill(many, { n: N(n) }) : fill(few, { n: N(n) });
    if (d >= 1) return form(d, t.tDay, t.tDays, t.tDays2, t.tDaysMany);
    if (h >= 1) return form(h, t.tHour, t.tHours, t.tHours2, t.tHoursMany);
    const m = Math.max(1, Math.round(ms / 60_000));
    return form(m, t.tMinute ?? fill(t.tMinutes, { n: N(1) }), t.tMinutes, t.tMinutes2, t.tMinutesMany);
  };

  const total = k.parts.length;
  const pct = Math.round((k.done / total) * 100);
  const left = total - k.done;
  const shareText =
    left === 0
      ? fill(t.shareTextDone, { title: k.title })
      : k.done === 0
        ? fill(ram?.shareTextFresh ?? t.shareTextFresh, { title: k.title })
        : fill(ram?.shareText ?? t.shareText, { title: k.title, left: N(left) });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      track('khatma_share', { method: 'copy', lang });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard refused — the link is in the address bar anyway */
    }
  };

  const nativeShare = async () => {
    try {
      await navigator.share({ title: k.title, text: shareText, url: shareUrl });
      track('khatma_share', { method: 'native', lang });
    } catch {
      /* the reader closed the sheet — nothing to do */
    }
  };

  // While the sheet is open: keep it inside the visible screen (the keyboard
  // shrinks it), hold the page behind it still, and let Escape close it.
  useEffect(() => {
    if (picking === null) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPicking(null);
    };
    document.addEventListener('keydown', onKey);
    const v = window.visualViewport;
    const onViewport = () => {
      if (!v) return;
      setVv({ top: v.offsetTop, height: v.height });
      // Keyboard up: bring the "take" button into view under the name field.
      if (document.activeElement === nameInput.current) {
        window.setTimeout(() => sheetActions.current?.scrollIntoView({ block: 'nearest' }), 30);
      }
    };
    onViewport();
    v?.addEventListener('resize', onViewport);
    v?.addEventListener('scroll', onViewport);
    return () => {
      html.style.overflow = prev;
      document.removeEventListener('keydown', onKey);
      v?.removeEventListener('resize', onViewport);
      v?.removeEventListener('scroll', onViewport);
      setVv(null);
    };
  }, [picking]);

  const closeSheet = () => {
    setPicking(null);
    if (errAt === 'sheet') {
      setErr('');
      setErrAt(null);
    }
  };

  const mineOpen = k.parts.filter((p) => p.mine && p.status === 'held');
  const complete = k.done === total;

  // ── Ramadan ──────────────────────────────────────────────────────────────
  const plan = ram ? k.ramadan : null;
  const canConfirm = !plan || (now !== null && now >= confirmOpensAt(plan));
  const localIso = (ms: number) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const today = now === null ? '' : localIso(now);
  const todays = ram ? k.parts.filter((p) => ram.iso[p.n - 1] === today) : [];
  const daysUntil = ram && today ? Math.round((Date.parse(ram.iso[0]) - Date.parse(today)) / 86400000) : 0;
  const untilStart = ram && daysUntil > 0
    ? fill(daysUntil === 1 ? ram.untilOne : daysUntil === 2 ? ram.untilTwo : daysUntil % 100 >= 3 && daysUntil % 100 <= 10 ? ram.untilFew : ram.untilMany, { n: N(daysUntil) })
    : '';
  const event = (n: number) => {
    const j = juzInfo(n, lang);
    const iso = ram!.iso[n - 1];
    return {
      uid: `${k.slug}-${n}`,
      title: fill(ram!.eventTitle, { juz: label(n), title: k.title }),
      description: fill(ram!.eventBody, { from: j.from, to: j.to, url: shareUrl }),
      start: iso.replace(/-/g, ''),
      end: new Date(Date.parse(iso) + 86400000).toISOString().slice(0, 10).replace(/-/g, ''),
    };
  };
  const googleHref = (n: number) => {
    const e = event(n);
    return 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
      action: 'TEMPLATE', text: e.title, dates: `${e.start}/${e.end}`, details: e.description,
    });
  };
  // One file for all of this reader's days; phones open it in their own calendar.
  const fileHref = () => 'data:text/calendar;charset=utf-8,' + encodeURIComponent(calendarFile(mineOpen.map((p) => event(p.n))));

  return (
    <div className="kh">
      <div className="kh-progress" role="group" aria-label={t.progressAria}>
        <div className="kh-bar" aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
        <p className="kh-count">
          <strong>{fill(t.countDone, { done: N(k.done), total: N(total) })}</strong>
          {/* A drawn divider, not «·»: beside Arabic-Indic digits a middle dot
              reads as a zero — «١ · ٢٨» looked like «١٠ ٢٨٠». */}
          <span className="kh-sub">
            {' '}
            <span className="kh-sep" aria-hidden="true" />{' '}
            {fill(ram?.heldCount ?? t.reading, { n: N(k.held) })}{' '}
            <span className="kh-sep" aria-hidden="true" />{' '}
            {fill(t.free, { n: N(k.free) })}
          </span>
        </p>
      </div>

      {complete && (
        <p className="kh-complete">
          {t.completeMsg} <a href={base}>{t.completeLink}</a>
        </p>
      )}

      {ram && !complete && untilStart && <p className="kh-ram-now">{untilStart}</p>}
      {ram && !complete && todays.map((p) => (
        <p className="kh-ram-now" key={p.n}>
          <strong>{fill(ram.todayH, { juz: label(p.n) })}</strong>{lang === 'en' ? ', ' : '، '}
          {p.status === 'done' ? ram.todayDone : p.status === 'free' ? ram.todayFree
            : p.reader ? fill(ram.heldBy, { name: p.reader }) : ram.held}
        </p>
      ))}

      {mineOpen.length > 0 && (
        <p className="kh-mine-note">
          {fill(ram?.mineNote ?? t.mineNote, { list: mineOpen.map((p) => N(p.n)).join(lang === 'en' ? ', ' : '، ') })}
          {ram && !canConfirm && <> {ram.confirmLater}</>}
          {ram && now !== null && (
            <>
              <br />
              <a className="kh-remind" href={fileHref()} download="ramadan-khatma.ics"
                onClick={() => track('khatma_remind', { method: 'file', lang })}>
                {ram.remindFile}
              </a>
            </>
          )}
        </p>
      )}

      {err && errAt === null && (
        <p className="kh-err" role="alert">
          {err}
        </p>
      )}

      <div className="kh-share" ref={shareBox}>
        {/* No "so others can take the rest" once there is no rest: a completed
            khatma keeps its share buttons (the message itself says it is done). */}
        {justDone && left > 0 ? (
          <p className="kh-thanks">{fill(t.thanksDone, { left: N(left) })}</p>
        ) : (
          !complete && <p>{ram?.sharePrompt ?? t.sharePrompt}</p>
        )}
        <div className="kh-share-row">
          <a
            className="kh-wa"
            href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => track('khatma_share', { method: 'whatsapp', lang })}
          >
            <WhatsAppLogo />
            {t.shareWa}
          </a>
          {canShare && (
            <button type="button" className="kh-native" onClick={() => void nativeShare()}>
              {ico(I_SHARE)}
              {t.shareNative}
            </button>
          )}
          <button type="button" className="kh-ghost" onClick={() => void copy()}>
            {ico(copied ? I_CHECK : I_LINK)}
            {copied ? t.shareCopied : t.shareCopy}
          </button>
        </div>
      </div>

      <ul className="kh-grid">
        {k.parts.map((p) => {
          const j = juzInfo(p.n, lang);
          const cls = p.mine && p.status === 'held' ? 'mine' : p.status;
          const statusWord =
            p.status === 'done' ? t.statusDone : p.status === 'held' ? (ram?.held ?? t.statusHeld) : t.statusFree;
          return (
            <li key={p.n} className={`kh-cell kh-${cls}${ram && ram.iso[p.n - 1] === today ? ' kh-today' : ''}`}>
              <button
                type="button"
                className="kh-face"
                disabled={busy === p.n || (p.status !== 'free' && !p.mine)}
                onClick={() => {
                  if (p.status === 'free') {
                    setErr('');
                    setErrAt(null);
                    setPicking(p.n);
                    window.setTimeout(() => nameInput.current?.focus(), 30);
                  }
                }}
                aria-label={fill(t.juzAria, { n: N(p.n), name: ram ? `${j.name} — ${ram.days[p.n - 1]}` : j.name, status: statusWord })}
              >
                <span className="kh-n">{label(p.n)}</span>
                {ram && <span className="kh-date">{ram.days[p.n - 1]}</span>}
                <span className="kh-name">{j.name}</span>
                <span className="kh-range">
                  {j.from} — {j.to}
                </span>
                {p.status === 'done' && <span className="kh-tag">{t.tagDone}</span>}
                {p.status === 'held' && !p.mine && (
                  <span className="kh-tag">{p.reader ? fill(ram?.heldBy ?? t.tagHeldBy, { name: p.reader }) : ram?.held ?? t.tagHeld}</span>
                )}
                {p.status === 'held' && p.mine && (
                  <span className="kh-tag">{ram?.tagMine ?? fill(t.tagMine, { time: untilText((p.expiresAt ?? 0) - Date.now()) })}</span>
                )}
                {p.status === 'free' && <span className="kh-tag kh-take">{t.tagTake}</span>}
              </button>

              {err && errAt === p.n && (
                <p className="kh-err kh-err-cell" role="alert">
                  {err}
                </p>
              )}

              {p.mine && p.status === 'held' && (
                <div className="kh-actions">
                  <a className="kh-read" href={juzReadHref(p.n, lang)} target="_blank" rel="noopener noreferrer">
                    {ico(I_BOOK, 15)}
                    {t.actRead}
                  </a>
                  {canConfirm && (
                    <button type="button" className="kh-done-btn" onClick={() => void act(p.n, 'complete')} disabled={busy === p.n}>
                      {ico(I_CHECK)}
                      {t.actDone}
                    </button>
                  )}
                  {ram && !canConfirm && (
                    <a className="kh-remind" href={googleHref(p.n)} target="_blank" rel="noopener noreferrer"
                      onClick={() => track('khatma_remind', { method: 'google', lang })}>
                      {ram.remindGoogle}
                    </a>
                  )}
                  <button
                    type="button"
                    className="kh-ghost"
                    onClick={() => void act(p.n, 'release')}
                    disabled={busy === p.n}
                  >
                    {ico(I_UNDO, 15)}
                    {t.actRelease}
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {picking !== null && (
        <div
          className="kh-modal"
          role="dialog"
          aria-modal="true"
          aria-label={fill(t.modalTitle, { n: label(picking), name: juzInfo(picking, lang).name })}
          style={vv ? { top: vv.top, height: vv.height, bottom: 'auto' } : undefined}
          onClick={(e) => {
            // A tap on the dimmed backdrop closes the sheet, as on any phone.
            if (e.target === e.currentTarget) closeSheet();
          }}
        >
          <div className="kh-sheet">
            <h3>{fill(t.modalTitle, { n: label(picking), name: juzInfo(picking, lang).name })}</h3>
            <p className="kh-hint">
              {fill(t.modalRange, { from: juzInfo(picking, lang).from, to: juzInfo(picking, lang).to })}
            </p>
            {/* The note comes before the name field, so that with the keyboard up
                the field and the "take" button sit together on screen. */}
            <p className="kh-note">{ram ? fill(ram.modalNote, { day: ram.days[picking - 1] }) : fill(t.modalNote, { hold: holdLabel })}</p>
            <label htmlFor="kh-name">{t.nameLabel}</label>
            <input
              id="kh-name"
              ref={nameInput}
              value={name}
              maxLength={32}
              placeholder={t.namePh}
              aria-describedby="kh-name-hint"
              enterKeyHint="done"
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') confirmClaim();
                if (e.key === 'Escape') closeSheet();
              }}
            />
            <p className="kh-name-hint" id="kh-name-hint">{t.nameHint}</p>
            {err && errAt === 'sheet' && (
              <p className="kh-err kh-err-sheet" role="alert">
                {err}
              </p>
            )}
            <div className="kh-sheet-actions" ref={sheetActions}>
              <button
                type="button"
                onClick={confirmClaim}
                disabled={busy !== null || k.parts[picking - 1]?.status !== 'free'}
              >
                {t.modalTake}
              </button>
              <button type="button" className="kh-ghost" onClick={closeSheet}>
                {t.modalCancel}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
