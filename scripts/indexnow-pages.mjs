import { createHash } from 'node:crypto';

export const ORIGIN = 'https://islamicdates.org';
export const digest = s => createHash('sha256').update(s).digest('hex').slice(0, 24);

// Ignore build-specific Astro hashes, script data, the sitewide countdown and
// footer. A new calendar day on a city page changes its opening sentence.
export function pageFingerprint(html) {
  const text = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1]
    ?? html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? html;
  const words = text.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const head = html.match(/<title>[^<]*<\/title>|<meta name="(?:description|robots|googlebot)"[^>]*>|<link rel="canonical"[^>]*>/gi);
  return digest(JSON.stringify([head, words]));
}

export function validManifest(manifest, commit, since) {
  return manifest?.version === 1 && (!commit || manifest.revision === digest(commit)) &&
    Number.isFinite(Date.parse(manifest.builtAt)) && (!since || Date.parse(manifest.builtAt) >= Date.parse(since)) &&
    manifest.pages?.['/'] && manifest.pages?.['/en/'] && manifest.pages?.['/ur/'] &&
    Object.entries(manifest.pages).every(([path, hash]) =>
      /^\/(?:[a-z0-9-]+\/)*$/.test(path) && /^[a-f0-9]{24}$/.test(hash));
}

export function selections(pages, previous) {
  const before = previous?.pages;
  const legacy = new Set(previous?.urls ?? []);
  const paths = Object.keys(pages);
  const year = new Date().getUTCFullYear();
  // First deployment or evicted cache: establish a baseline without submitting
  // thousands of unrelated historic converter URLs.
  const changed = paths.filter(path => before
    ? before[path] !== pages[path]
    : (/^\/(?:(?:en|ur)\/)?(?:$|prayer-times\/[a-z-]+\/)/.test(path) ||
      [year, year + 1].some(y => path.endsWith(`-${y}/`)) ||
      (legacy.size && !legacy.has(ORIGIN + path))));
  const absent = before ? Object.keys(before).filter(p => !Object.hasOwn(pages, p)) : [];
  return { changed, absent };
}
