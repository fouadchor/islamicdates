// Run npm run build, then npm test. Network access is never needed by the tests.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { digest, pageFingerprint, selections, validManifest } from './indexnow-pages.mjs';

const read = path => readFileSync(join('dist', path), 'utf8');
const html = path => read(join(path, 'index.html'));
const manifest = JSON.parse(read('indexnow-revisions.json'));
const locales = ['/', '/en/', '/ur/'];
const require = createRequire(import.meta.url);

test('shared prayer clock and Qibla logic, including midnight and GPS accuracy', () => {
  const dir = mkdtempSync(join(tmpdir(), 'islamicdates-test-'));
  try {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'),
      '--target', 'ES2022', '--module', 'commonjs', '--skipLibCheck', '--strict',
      '--outDir', dir, 'src/lib/prayer-clock.ts', 'src/lib/occasion-time.ts']);
    writeFileSync(join(dir, 'package.json'), '{"type":"commonjs"}');
    const { qiblaBearing, zoneOffsetHours } = require(join(dir, 'qibla.js'));
    const { cityDate, livePrayer } = require(join(dir, 'prayer-clock.js'));
    const { nextOccasion } = require(join(dir, 'occasion-time.js'));
    const { fmtTime } = require(join(dir, 'prayer.js'));
    assert.equal(qiblaBearing(21.4225, 39.8262), null);
    assert.equal(qiblaBearing(21.42251, 39.8262, 15), null);
    assert.equal(qiblaBearing(21.42, 39.8262), 0); // due north is valid
    assert.equal(qiblaBearing(21.43, 39.8262), 180);
    const utc = new Date('2026-12-15T21:05Z');
    const doha = { lat: 25.2854, lng: 51.5310, zone: 'Asia/Qatar' };
    assert.equal(cityDate(utc, doha.zone).toISOString().slice(0, 10), '2026-12-16');
    assert.equal(cityDate(utc, 'America/New_York').toISOString().slice(0, 10), '2026-12-15');
    const opts = { method: 'Qatar', asr: 'Standard', highLat: 'NightMiddle' };
    const day = livePrayer(utc, doha, opts);
    const eve = livePrayer(new Date('2026-12-15T20:59Z'), doha, opts);
    assert.equal(eve.tomorrow, true);
    assert.equal(day.tomorrow, false);
    assert.equal(fmtTime(day.nextH, false, 'en'), fmtTime(eve.nextH, false, 'en'));
    assert.equal(zoneOffsetHours('America/New_York', new Date('2027-03-14T06:55Z')), -5);
    assert.equal(zoneOffsetHours('America/New_York', new Date('2027-03-14T07:05Z')), -4);
    const night = nextOccasion(1448, 9, 27, new Date('2027-03-05'));
    assert.equal(night.start.toISOString().slice(0, 10), '2027-03-05');
    assert.equal(night.date.toISOString().slice(0, 10), '2027-03-06');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('all homepages open with a header shortcut and one group Khatma card before the date and tools', async () => {
  globalThis.caches ??= {};
  const { default: app } = await import('../dist/_worker.js/index.js');
  for (const path of locales) {
    const response = await app.fetch(new Request('https://islamicdates.org' + path),
      { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } },
      { waitUntil() {} });
    assert.equal(response.status, 200);
    const text = await response.text();
    assert.ok(text.includes('id="home-city"'));
    assert.ok(text.includes(`data-prayer="${path}prayer-times/qatar/doha/"`));
    assert.ok(text.includes(`data-imsak="${path}imsakiyah/qatar/doha/"`));
    const header = text.match(/<header\b[^>]*>([\s\S]*?)<\/header>/)?.[1] ?? '';
    const shortcuts = [...header.matchAll(/<a\b[^>]*\bdata-ga="khatma_home_header"[^>]*>/g)];
    assert.equal(shortcuts.length, 1, path);
    assert.ok(shortcuts[0][0].includes(`href="${path}khatma/"`), path);
    assert.match(text, /<div class="hero-band has-door"[^>]*>\s*<section class="kh-door"/);
    const links = [...text.matchAll(/<a\b[^>]*\bdata-ga="khatma_home_cta"[^>]*>/g)];
    assert.equal(links.length, 1, path);
    assert.ok(links[0][0].includes(`href="${path}khatma/"`), path);
    const date = text.indexOf('<h1', links[0].index);
    assert.ok(links[0].index < date && date < text.indexOf('id="home-city"'), path);
    for (const id of ['calendar', 'converter', 'occasions']) {
      assert.equal(text.split(`id="${id}"`).length, 2);
    }
    assert.match(html(path+'printable/'), /<h1\b[^>]*>[^<]+<\/h1>/);
    assert.ok(html(path+'printable/').includes('id="print-sheet"'));
  }
});

test('Makkah prayer and mosque pages do not print a zero bearing in visible or FAQ text', () => {
  for (const locale of locales) {
    for (const group of ['prayer-times', 'mosques']) {
      const text = html(`${locale}${group}/saudi-arabia/makkah/`);
      assert.doesNotMatch(text, /\b0\.0°|undefined°|NaN°/);
      assert.ok(text.includes(`href="${locale}qibla/"`));
    }
    assert.ok(html(locale+'prayer-times/qatar/doha/').includes('252.6°'));
  }
});

test('event date, Google Calendar, ICS and local countdown agree across languages', () => {
  for (const locale of locales) {
    for (const [slug, date] of Object.entries({
      'laylat-al-qadr': '2027-03-05', 'mid-shaban': '2027-01-22',
      'last-ten-nights-of-ramadan': '2027-02-27', ramadan: '2027-02-08',
      'eid-al-adha': '2027-05-16',
      // Fall twice in 2027: these pages move on to December once January passes.
      ...(Date.now() < Date.parse('2027-01-04') ? { 'isra-and-miraj': '2027-01-04', 'start-of-shaban': '2027-01-09' } : {}),
    })) {
      const text = html(`${locale}${slug}-2027/`);
      const start = date.replaceAll('-', '');
      const end = new Date(Date.parse(date) + 86400000).toISOString().slice(0, 10).replaceAll('-', '');
      assert.ok(text.includes(`dates=${start}%2F${end}`));
      assert.ok(text.includes(`targetIso = "${date}"`));
      const ics = decodeURIComponent(text.match(/id="ics-btn" href="data:text\/calendar;charset=utf-8,([^"]+)"/)[1]);
      assert.ok(ics.includes('DTSTART;VALUE=DATE:' + start + '\r\n'));
      assert.ok(ics.includes('DTEND;VALUE=DATE:' + end + '\r\n'));
      assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
      for (const line of ics.split('\r\n')) assert.ok(Buffer.byteLength(line) <= 75);
      if (slug === 'ramadan') {
        assert.ok(text.includes(`href="${locale}1451/ramadan/"`));
        assert.ok(text.includes(`href="${locale}1452/ramadan/"`));
      }
    }
  }
});

test('Rajab–Shaban pages carry the season dates, link to each other and can be shared', () => {
  for (const locale of locales) {
    const mid = html(`${locale}mid-shaban-2027/`);
    const shaban = html(`${locale}start-of-shaban-2027/`);
    const isra = html(`${locale}isra-and-miraj-2027/`);
    for (const text of [mid, shaban, isra]) {
      assert.ok(text.includes('data-ga="occasion_whatsapp"'));
      const main = text.match(/<main[\s\S]*?<\/main>/)[0];
      assert.doesNotMatch(main, /undefined|NaN/);
    }
    assert.ok(mid.includes(`href="${locale}start-of-shaban-2027/"`));
    assert.ok(isra.includes(`href="${locale}start-of-shaban-`));
    assert.ok(html(`${locale}start-of-rajab-2026/`).includes(`href="${locale}start-of-shaban-2027/"`));
    assert.ok(html(`${locale}ramadan-2027/`).includes(`href="${locale}start-of-shaban-2027/"`));
    // Far years stay live without the share row.
    assert.ok(!html(`${locale}start-of-shaban-2034/`).includes('occasion_whatsapp'));
  }
});

test('displayed fast length equals displayed Maghrib minus Fajr on every timetable', t => {
  const paths = Object.keys(manifest.pages).filter(p => /^\/(?:(?:en|ur)\/)?imsakiyah\/[^/]+\/[^/]+\/$/.test(p));
  assert.ok(paths.length >= 792);
  const time = v => {
    const [,hour,minute,suffix] = v.trim().match(/^(\d+):(\d+) (.+)$/);
    assert.ok(['AM','PM','ص','م','صبح','شام'].includes(suffix));
    return (Number(hour) % 12 + (['PM','م','شام'].includes(suffix) ? 12 : 0)) * 60 + Number(minute);
  };
  let total = 0;
  for (const path of paths) {
    const content = html(path);
    const rows = [...content.matchAll(/<tr[^>]*data-date="([^"]+)"[^>]*>(.*?)<\/tr>/gs)];
    assert.ok(rows.length === 29 || rows.length === 30, path);
    for (const [,date,row] of rows) {
      const [,fajr,maghrib,duration] = row.match(/ims-suhoor"[^>]*>([^<]+).*ims-iftar"[^>]*>([^<]+).*ims-dur"[^>]*>([^<]+)/s);
      const [hours,minutes] = duration.match(/\d+/g).map(Number);
      assert.equal(hours * 60 + minutes, (time(maghrib) - time(fajr) + 1440) % 1440, path + date);
      total++;
    }
  }
  assert.doesNotMatch(html('imsakiyah/south-africa/cape-town/'), /إذ تطول ساعات النهار/);
  t.diagnostic(`${paths.length} localized schedules, ${total} rows`);
});

test('IndexNow rejects a stale deploy, ignores unchanged pages and notices edits at the same URL', () => {
  assert.ok(validManifest(manifest));
  assert.ok(!validManifest(manifest, 'wrong'));
  assert.ok(!validManifest(manifest, null, '2099-01-01T00:00:00Z'));
  assert.ok(read('sitemap-0.xml').includes('<lastmod>'));
  assert.deepEqual(selections(manifest.pages, manifest), { changed: [], absent: [] });
  const city = '/prayer-times/qatar/doha/';
  const pages = { ...manifest.pages, [city]: digest('updated'), '/new/': digest('new') };
  assert.deepEqual(selections(pages, manifest).changed.sort(), ['/new/', city].sort());
  assert.equal(pageFingerprint(html(city)), manifest.pages[city]);
  assert.notEqual(pageFingerprint('<main>04:51</main>'), pageFingerprint('<main>04:52</main>'));
  assert.equal(pageFingerprint('<header>1</header><main>A</main>'), pageFingerprint('<header>2</header><main>A</main>'));
});

test('every meta description fits Bing (25–160 characters) and answer pages are never cut short', t => {
  // Bing Webmaster Tools flags "Meta Description too long or too short" outside 25–160.
  const decode = v => v
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const files = readdirSync('dist', { recursive: true }).filter(f => /(?:^|[\\/])index\.html$/.test(f));
  const answerPage = /^(?:(?:en|ur)\/)?(?:prayer-times\/|imsakiyah\/|mosques\/|\d{4}\/|[a-z-]+-\d{4}\/)/;
  const bad = [];
  let checked = 0;
  for (const file of files) {
    const m = readFileSync(join('dist', file), 'utf8').match(/<meta name="description" content="([^"]*)"/);
    if (!m) continue;
    const path = file.replace(/\\/g, '/').replace(/index\.html$/, '');
    const desc = decode(m[1]);
    const n = [...desc].length;
    checked++;
    if (n > 160 || n < 25) bad.push(`${n} /${path}`);
    else if (answerPage.test(path) && desc.endsWith('…')) bad.push(`cut /${path}: ${desc}`);
  }
  assert.deepEqual(bad.slice(0, 20), [], `${bad.length} pages`);
  assert.ok(checked > 9000, `${checked} descriptions checked`);
  t.diagnostic(`${checked} descriptions within 25–160 characters`);
});

test('tool pages open with their title; the 404 page is ad-free, unindexed and trilingual; countdowns use the right Arabic plural', async () => {
  for (const locale of locales) {
    for (const tool of ['prayer-times', 'qibla', 'zakat', 'age']) {
      // <main> is a flex column placed with CSS `order`: an order on the title
      // alone sends it below every section that has none.
      assert.match(html(`${locale}${tool}/`), /<main[^>]*>\s*<header class="tool-head"[^>]*>\s*<h1/, locale + tool);
    }
  }
  const missing = read('404.html');
  assert.match(missing, /<meta name="robots" content="noindex/);
  assert.ok(!missing.includes('adsbygoogle.js'));
  for (const lang of ['ar', 'en', 'ur']) assert.ok(missing.includes(`data-lang="${lang}"`));
  assert.ok(!Object.keys(manifest.pages).some(p => p.includes('404')));

  const dir = mkdtempSync(join(tmpdir(), 'islamicdates-days-'));
  try {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '--target', 'ES2022',
      '--module', 'commonjs', '--skipLibCheck', '--strict', '--outDir', dir, 'src/lib/days-left.ts']);
    writeFileSync(join(dir, 'package.json'), '{"type":"commonjs"}');
    const { daysLeftAr, DAYS_LEFT_AR_JS } = require(join(dir, 'days-left.js'));
    const inline = new Function(`return ${DAYS_LEFT_AR_JS}`)();
    for (const [n, text] of [[1, 'باقٍ يوم واحد'], [2, 'باقٍ يومان'], [3, 'باقٍ 3 أيام'], [10, 'باقٍ 10 أيام'],
      [11, 'باقٍ 11 يوماً'], [48, 'باقٍ 48 يوماً'], [100, 'باقٍ 100 يوم'], [105, 'باقٍ 105 أيام'], [144, 'باقٍ 144 يوماً']]) {
      assert.equal(daysLeftAr(n), text);
    }
    for (let n = 1; n <= 400; n++) assert.equal(inline(n), daysLeftAr(n));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('occasion tables keep their columns when an ad lands inside a row', () => {
  // Google's Auto ads insert slots between table cells. The rows must be grids
  // that keep cells on the first line and push anything else below them.
  for (const locale of locales) {
    const text = html(`${locale}ramadan-2027/`);
    const tables = [...text.matchAll(/<table\b[^>]*>[\s\S]*?<\/table>/g)].map(m => m[0]);
    assert.equal(tables.length, 3, locale);
    for (const table of tables) {
      assert.match(table, /^<table class="occ-table" role="table"/);
      for (const [, row] of table.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/g)) {
        assert.equal([...row.matchAll(/<t[hd]\b/g)].length, 3); // the grid declares three columns
        assert.equal([...row.matchAll(/<t[hd]\b[^>]*\brole="/g)].length, 3);
      }
    }
  }
  const css = readdirSync('dist/_astro').filter(f => f.endsWith('.css')).map(f => read(join('_astro', f))).join('\n') + html('ramadan-2027/');
  assert.match(css, /\.occ-table tr\s*>\s*:not\(th,\s*td\)\s*\{[^}]*grid-row:\s*2/);
});

test('Ramadan khatma: every juz has its day, keeps its reader until then, and ordinary khatmas are untouched', () => {
  const dir = mkdtempSync(join(tmpdir(), 'islamicdates-khatma-'));
  try {
    execFileSync(process.execPath, [require.resolve('typescript/bin/tsc'), '--target', 'ES2022', '--module', 'commonjs',
      '--skipLibCheck', '--lib', 'ES2022,DOM', '--outDir', dir, 'src/lib/khatma.ts', 'src/lib/khatma-ramadan-i18n.ts']);
    writeFileSync(join(dir, 'package.json'), '{"type":"commonjs"}');
    const { effective } = require(join(dir, 'khatma.js'));
    const R = require(join(dir, 'khatma-ramadan.js'));
    const { ramadanT } = require(join(dir, 'khatma-ramadan-i18n.js'));
    const at = s => Date.parse(s);
    const plan = R.ramadanPlan(1448);
    assert.deepEqual([plan.days, new Date(plan.start).toISOString().slice(0, 10)], [29, '2027-02-08']);
    // Thirty juz' in twenty-nine days: the last two share the last day.
    assert.deepEqual([1, 28, 29, 30].map(n => R.juzDay(n, plan)), [1, 28, 29, 29]);
    assert.equal(R.juzDate(30, plan).toISOString().slice(0, 10), '2027-03-08');
    // Taken in January, kept until its day and two more have passed.
    const juz17 = { part_no: 17, status: 'held', claimed_at: at('2027-01-02T10:00Z') };
    assert.equal(effective(juz17, 48, at('2027-02-26T23:59Z'), plan), 'held');
    assert.equal(effective(juz17, 48, at('2027-02-27T00:00Z'), plan), 'free');
    // Picked up late: the ordinary hold applies.
    const late = { part_no: 1, status: 'held', claimed_at: at('2027-02-20T10:00Z') };
    assert.equal(effective(late, 48, at('2027-02-22T09:00Z'), plan), 'held');
    assert.equal(effective(late, 48, at('2027-02-22T10:00Z'), plan), 'free');
    // Without a plan nothing changed.
    assert.equal(effective(late, 24, at('2027-02-21T09:59Z')), 'held');
    assert.equal(effective(late, 24, at('2027-02-21T10:00Z')), 'free');
    assert.equal(R.ramadanYear(new Date('2027-03-08')), 1448);
    assert.equal(R.ramadanYear(new Date('2027-03-09')), 1449);
    assert.ok(R.ramadanSeason(new Date('2026-12-25')) && !R.ramadanSeason(new Date('2027-04-01')));
    for (const lang of ['ar', 'en', 'ur']) {
      const t = ramadanT(lang, plan);
      assert.equal(t.grid.days.length, 30);
      assert.doesNotMatch(JSON.stringify(t), /undefined|NaN/);
      assert.ok([...t.metaTitle].length <= 65, t.metaTitle);
    }
  } finally { rmSync(dir, { recursive: true, force: true }); }
  const routes = JSON.parse(read('_routes.json'));
  const sitemap = read('sitemap-0.xml');
  for (const locale of locales) {
    const page = html(`${locale}khatma/ramadan/`);
    assert.ok(page.includes('data-plan="ramadan"'));
    assert.equal([...page.matchAll(/<tr\b/g)].length, 31);
    assert.ok(!html(`${locale}khatma/`).includes('data-plan='));
    assert.ok(sitemap.includes(`https://islamicdates.org${locale}khatma/ramadan/<`));
    // Without these the Worker would read "ramadan" as a khatma's slug.
    assert.ok(routes.exclude.includes(`${locale}khatma/ramadan`) && routes.exclude.includes(`${locale}khatma/ramadan/`));
  }
});

// <main> is a flex column placed with CSS order. A section without one, or with a
// fraction (invalid, so ignored), counts as 0 and jumps above the page's title:
// that is how the city list came to open the Ramadan month page and the «what
// marks this day» box came before the answer on every converter page.
test('every section order is a whole number and the title opens the page', () => {
  const pages = ['1448/ramadan/', '1448/rajab/', '1448/', 'convert/1448-7-15/', 'convert/1448-1-10/', 'mosques-near-me/', 'ramadan-2027/', 'eid-al-adha-2027/', 'fasting/'];
  for (const locale of locales) for (const page of pages) {
    const main = html(locale + page).match(/<main\b[^>]*>([\s\S]*?)<\/main>/)[1];
    const orders = [...main.matchAll(/<section\b([^>]*)>/g)].map(([, attrs]) => attrs.match(/["; ]order:\s*([^;"]+)/)?.[1] ?? '0');
    assert.ok(orders.every(o => /^\d+$/.test(o)), `${locale}${page}: ${orders}`);
    const lead = main.slice(0, main.indexOf('<h1'));
    assert.ok(!/<h2|<section[\s\S]*<section/.test(lead), `${locale}${page} opens with something else`);
    if (orders[0] !== '0') assert.ok(orders.slice(1).every(o => +o >= +orders[0]), `${locale}${page}: ${orders}`);
  }
});

test('links are never nested, and inline display cannot reveal a hidden badge', () => {
  for (const page of ['articles/umm-al-qura-calendar/', 'mosques/', 'convert/1448-7-15/']) {
    assert.doesNotMatch(html(`/${page}`), /<a\b[^>]*>(?:(?!<\/a>)[\s\S])*<a\b/, page);
  }
  const css = readdirSync('dist/_astro').filter(f => f.endsWith('.css')).map(f => read(join('_astro', f))).join('\n') + html('mosques/');
  assert.match(css, /\[hidden\]\s*\{\s*display:\s*none\s*!important/);
});
