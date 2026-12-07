import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import cloudflare from '@astrojs/cloudflare';
import sitemap from '@astrojs/sitemap';
import { convIsIndexable, parseSlug } from './src/lib/convert.ts';
import { monthIsIndexable, yearIsIndexable, H_MON_SLUG } from './src/lib/months.ts';
import { occIsIndexable, OCCASIONS } from './src/lib/occasions.ts';
import { imsakCityIsIndexable } from './src/lib/imsakiyah.ts';

// Pages outside their indexable window ship with a Google-only noindex
// (<meta name="googlebot" content="noindex">; Bing still indexes them and finds
// them through the separate, Bing-only sitemap-bing.xml written after the build).
// Listing them in this sitemap too would trip "Submitted URL marked noindex" in
// Search Console — and, worse, keep asking Google to re-crawl URLs it has already
// declined — so the same predicates that drive the meta tag also gate the
// sitemap. One source of truth per page family, imported from src/lib.
const CONV_RE  = /\/convert\/([0-9]+-[0-9]+-[0-9]+)\/?$/;
const MONTH_RE = new RegExp(`/([0-9]{4})/(${H_MON_SLUG.join('|')})/?$`);
// Hijri year pages: /1448/, /en/1448/, /ur/1448/ — the year directly under the
// site root or a language prefix, nothing after it.
const YEAR_RE  = /^https?:\/\/[^/]+\/(?:(?:en|ur)\/)?([0-9]{4})\/?$/;
const OCC_RE   = new RegExp(`/(${OCCASIONS.map(o => o.slug).join('|')})-([0-9]{4})/?$`);

function pageIsIndexable(url) {
  const c = url.match(CONV_RE);
  if (c) {
    const p = parseSlug(c[1]);
    return p ? convIsIndexable(p.hy, p.hm, p.hd) : true;
  }
  const m = url.match(MONTH_RE);
  if (m) return monthIsIndexable(Number(m[1]));

  const y = url.match(YEAR_RE);
  if (y) return yearIsIndexable(Number(y[1]));

  const o = url.match(OCC_RE);
  if (o) return occIsIndexable(Number(o[2]));

  // Per-city imsakiyah pages: in the Ramadan window and a featured city (the
  // directory index stays indexable year-round).
  const im = url.match(/\/imsakiyah\/([^/]+)\/([^/]+)\/?$/);
  if (im) return imsakCityIsIndexable(im[1], im[2]);

  return true;
}

export default defineConfig({
  // Static by default (every existing page stays prerendered exactly as before);
  // individual pages opt into request-time SSR with `export const prerender = false`.
  output: 'hybrid',
  adapter: cloudflare({
    // Gives `astro dev` the Pages bindings (the khatma feature's D1) from
    // wrangler.dev.toml. Named .dev.toml so the deployed Pages project keeps
    // using its dashboard configuration rather than a file in the repo.
    platformProxy: { enabled: true, configPath: 'wrangler.dev.toml' },
  }),
  integrations: [
    react(),
    sitemap({
      // Utility/no-index routes to keep out of the sitemap.
      filter: (page) =>
        !page.includes('/embed') &&
        !page.includes('/404') &&
        pageIsIndexable(page),
      // Pages the crawler cannot discover on its own:
      //   • the homepages and on-this-day index are request-time SSR
      //     (prerender=false), so no static file is emitted for them;
      //   • the Kids pages are hand-authored HTML in public/, which the
      //     integration never scans — they are indexable, self-canonical and
      //     carry hreflang, so leaving them out was simply a gap.
      customPages: [
        'https://islamicdates.org/',
        'https://islamicdates.org/en/',
        'https://islamicdates.org/ur/',
        'https://islamicdates.org/on-this-day/',
        'https://islamicdates.org/en/on-this-day/',
        'https://islamicdates.org/ur/on-this-day/',
        'https://islamicdates.org/kids/',
        'https://islamicdates.org/en/kids/',
        'https://islamicdates.org/ur/kids/',
      ],
      // No lastmod, changefreq or priority.
      //
      // These were previously emitted as `new Date()` / 'weekly' / 0.7 — the same
      // three values on all ~6,800 URLs, with lastmod jumping to the current time
      // on every deploy. A lastmod that says "everything changed just now" whenever
      // anything is rebuilt is worse than none: Google treats an unreliable lastmod
      // as a reason to disregard the signal for the whole file. There is no honest
      // per-page date to put here either, since these pages are generated from
      // shared data and templates rather than edited individually, so the field is
      // omitted rather than faked. changefreq and priority are ignored by Google
      // outright, and carried no information at a single uniform value.
    }),
  ],
  site: 'https://islamicdates.org',
  vite: {
    build: {
      // Never inline font files into CSS. Vite base64-inlines any asset under
      // 4 KB, and the self-hosted @fontsource subsets include a few that small —
      // each inlined twice (woff2 and the woff fallback the browser never
      // fetches). That grew the render-blocking stylesheet from 5 KB to 28 KB
      // gzipped on every page, cancelling what self-hosting the fonts saved.
      assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/i.test(file) ? false : undefined),
    },
    plugins: [{
      // @fontsource-variable names its faces "Noto Naskh Arabic Variable" and
      // "Plus Jakarta Sans Variable". Drop the suffix so the site's existing
      // font-family stacks (Layout.astro and a dozen component styles) match
      // them as they matched Google's faces of the same names.
      name: 'fontsource-variable-family-names',
      enforce: 'pre',
      transform(code, id) {
        if (!/@fontsource-variable\/[^/]+\/[^/]+\.css(\?|$)/.test(id)) return null;
        return { code: code.replace(/font-family: '([^']+) Variable'/g, "font-family: '$1'"), map: null };
      },
    }],
  },
});
