// Keeps every <meta name="description"> within what Bing accepts.
//
// Why (Bing Webmaster Tools → URL Inspection, 19 Dec 2026): /en/ramadan-2027/ and
// /prayer-times/egypt/ were both flagged "Meta Description too long or too short".
// Bing wants 25–160 characters; a build on 19 Dec had 2,109 pages over 160
// (every prayer-times city and country page, most occasion, imsakiyah, year and
// mosque pages). Templates write their description as whole sentences, most
// important first, so the fix is to keep as many whole sentences as fit. A page
// whose first sentence alone is too long is a template to shorten; the cut at a
// clause or word (with "…") is only a safety net, and the regression test lists
// such pages.

export const META_DESCRIPTION_MAX = 160;
export const META_DESCRIPTION_MIN = 25;

const len = (s: string) => [...s].length;

// Abbreviations whose full stop is not the end of a sentence.
const ABBREV = /(?:\b(?:St|Mt|Dr|Ft|Jr|Sr|Mr|Mrs|vs|No|approx|e\.g|i\.e|a\.m|p\.m)|\b[A-Z]\.[A-Z])\.$/;

/** Split text into sentences, keeping each sentence's closing punctuation. */
export function sentences(text: string): string[] {
  const out: string[] = [];
  const re = /[.!?؟۔](?=\s+(?![a-z]))/g;
  let start = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const end = m.index + 1;
    const piece = text.slice(start, end);
    if (ABBREV.test(piece)) continue;
    out.push(piece.trim());
    start = end;
  }
  const rest = text.slice(start).trim();
  if (rest) out.push(rest);
  return out.filter(Boolean);
}

/** Shorten one sentence at the last clause break (or word) that fits, ending with "…". */
function cut(sentence: string, max: number): string {
  const chars = [...sentence];
  const room = chars.slice(0, max - 1).join('');
  const clause = Math.max(room.lastIndexOf('، '), room.lastIndexOf(', '), room.lastIndexOf(' — '), room.lastIndexOf('؛ '), room.lastIndexOf('; '));
  const at = clause >= len(room) * 0.6 ? clause : room.lastIndexOf(' ');
  return (at > 0 ? room.slice(0, at) : room).replace(/[\s،,;؛:—-]+$/, '') + '…';
}

/**
 * The description as given when it fits; otherwise the leading whole sentences
 * that fit within `max` characters.
 */
export function fitDescription(text: string, max = META_DESCRIPTION_MAX): string {
  const clean = (text ?? '').replace(/\s+/g, ' ').trim();
  if (len(clean) <= max) return clean;
  const parts = sentences(clean);
  let out = '';
  for (const p of parts) {
    const next = out ? `${out} ${p}` : p;
    if (len(next) > max) break;
    out = next;
  }
  return out || cut(parts[0] ?? clean, max);
}
