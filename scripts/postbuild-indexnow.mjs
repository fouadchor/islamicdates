// Publish the revisions of public sitemap pages with the atomic Pages deploy.
// No requests, analytics, user-created links or credentials are needed.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { ORIGIN, digest, pageFingerprint, validManifest } from './indexnow-pages.mjs';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const read = name => readFileSync(join(dist, name), 'utf8');
const locations = xml => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map(m => {
  const u = new URL(m[1]);
  if (u.origin !== ORIGIN || u.search || u.hash) throw new Error('Unexpected sitemap URL');
  return u.pathname;
});
const maps = [...locations(read('sitemap-index.xml')), '/sitemap-bing.xml'];
const pages = {};
const builtAt = new Date();
const civil = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(builtAt);
for (const file of maps) {
  const xml = read(file);
  const paths = locations(xml);
  if (!paths.length && file !== '/sitemap-bing.xml') throw new Error(`No URLs in ${file}`);
  let output = xml;
  for (const path of paths) {
    if (/^\/(?:(?:en|ur)\/)?(?:on-this-day\/)?$/.test(path)) {
      pages[path] = digest(civil); // Request-time pages change with the local day.
      continue;
    }
    const html = read(join(path, 'index.html'));
    if (/<meta name="robots" content="noindex/i.test(html)) continue;
    pages[path] = pageFingerprint(html);
    // Only original articles have explicit editorial modification dates.
    if (path.startsWith('/articles/')) {
      const date = html.match(/"dateModified"\s*:\s*"(\d{4}-\d\d-\d\d)/)?.[1];
      if (date && date <= civil) {
        const loc = `<loc>${ORIGIN}${path}</loc>`;
        output = output.replace(loc + '</url>', `${loc}<lastmod>${date}</lastmod></url>`);
      }
    }
  }
  if (output !== xml) writeFileSync(join(dist, file), output);
}
const data = { version: 1, revision: digest(process.env.CF_PAGES_COMMIT_SHA || 'local'), builtAt: builtAt.toISOString(), pages };
if (!validManifest(data)) throw new Error('Invalid IndexNow page manifest');
writeFileSync(join(dist, 'indexnow-revisions.json'), JSON.stringify(data));
console.log(`[postbuild] recorded ${Object.keys(pages).length} public page revisions`);
