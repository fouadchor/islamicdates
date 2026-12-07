// Post-build: write dist/sitemap-bing.xml — the pages that carry a Google-only
// noindex (<meta name="googlebot" content="noindex">, set through Layout's
// `googleNoindex` prop on the templated families outside their window).
//
// Why a separate file: the main sitemap (sitemap-index.xml, referenced from
// robots.txt) is read by Google and Bing alike, and listing pages Google is told
// not to index there would trip "Submitted URL marked noindex" in Search Console
// and keep asking Google to recrawl them. This file is NOT referenced from
// robots.txt; it is submitted in Bing Webmaster Tools only, and
// scripts/indexnow-submit.mjs reads it so new entries reach Bing through IndexNow
// (which Google does not use).
//
// Source of truth is the built HTML itself, so the list can never disagree with
// the meta tags. Node 20+, no dependencies.
import { readdirSync, openSync, readSync, closeSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const ORIGIN = 'https://islamicdates.org';
const MARK = /<meta name="googlebot" content="noindex/;
const ROBOTS_NOINDEX = /<meta name="robots" content="noindex/;

function head(file, bytes = 6000) {
  const fd = openSync(file, 'r');
  const buf = Buffer.alloc(bytes);
  const n = readSync(fd, buf, 0, bytes, 0);
  closeSync(fd);
  return buf.toString('utf8', 0, n);
}

const urls = [];
(function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name === 'index.html') {
      const h = head(p);
      if (MARK.test(h) && !ROBOTS_NOINDEX.test(h)) {
        const rel = relative(DIST, p).split(sep).slice(0, -1).join('/');
        urls.push(`${ORIGIN}/${rel ? rel + '/' : ''}`);
      }
    }
  }
})(DIST);

urls.sort();
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n' +
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(u => `<url><loc>${u}</loc></url>`).join('\n') +
  '\n</urlset>\n';

writeFileSync(join(DIST, 'sitemap-bing.xml'), xml);
console.log(`[postbuild] wrote sitemap-bing.xml (${urls.length} Google-noindex URLs for Bing)`);
