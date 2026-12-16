// Run only against the matching production deployment. --match remains a
// manual override. --dry-run never sends URLs or advances state.
import { ORIGIN, selections, validManifest } from './indexnow-pages.mjs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const HOST = 'islamicdates.org';
// Public by design: IndexNow verifies ownership by fetching this file from the
// site root (public/<key>.txt). Same key as the OpenSEO project.
const KEY = '7a70b0f5ac9c4c47b6e3d424ddf110de';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10000; // protocol maximum per request
const STATE_FILE = '.indexnow/state.json';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const changed = args.includes('--changed');
const matchIdx = args.indexOf('--match');
const match = matchIdx >= 0 ? args[matchIdx + 1] : null;

if (!changed && !match) {
  console.error('Usage: indexnow-submit.mjs (--changed | --match <regex>) [--dry-run]');
  process.exit(2);
}

async function deployed() {
  const commit = process.env.EXPECTED_COMMIT;
  const since = process.env.DEPLOY_NOT_BEFORE;
  const attempts = commit ? 48 : 1;
  for (let i = 0; i < attempts; i++) {
    try {
      const r = await fetch(`${ORIGIN}/indexnow-revisions.json`, {
        cache: 'no-store', signal: AbortSignal.timeout(10000),
      });
      const data = r.ok && await r.json();
      if (validManifest(data, commit, since)) return data;
    } catch (err) { console.warn(`Deployment check: ${err.message}`); }
    if (i + 1 < attempts) await new Promise(resolve => setTimeout(resolve, 15000));
  }
  throw new Error('Could not verify the expected production deployment. Nothing submitted.');
}

async function readState() {
  try { return JSON.parse(await readFile(STATE_FILE, 'utf8')); } catch { return null; }
}

async function submit(urls) {
  const list = [...new Set(urls)].filter(u => u.startsWith(`${ORIGIN}/`));
  if (!list.length) { console.log('Nothing to submit.'); return; }
  console.log(`${dryRun ? 'Would submit' : 'Submitting'} ${list.length} URL(s):`);
  for (const u of list.slice(0, 40)) console.log('  ' + u);
  if (list.length > 40) console.log(`  … and ${list.length - 40} more`);
  if (dryRun) return;
  for (let i = 0; i < list.length; i += BATCH) {
    const urlList = list.slice(i, i + BATCH);
    const r = await fetch(ENDPOINT, {
      method: 'POST', signal: AbortSignal.timeout(30000),
      headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: `${ORIGIN}/${KEY}.txt`, urlList }),
    });
    // 200 = received, 202 = received and the key check is still pending.
    if (r.status !== 200 && r.status !== 202) {
      throw new Error(`IndexNow answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
    }
    console.log(`IndexNow: ${r.status} for ${urlList.length} URL(s).`);
  }
}

const { pages } = await deployed();
if (match) {
  const re = new RegExp(match);
  await submit(Object.keys(pages).map(p => ORIGIN + p).filter(url => re.test(url)));
} else {
  const { changed, absent } = selections(pages, await readState());
  // A sitemap omission is not proof of deletion. Verify a small number of
  // removals; a large unexpected drop must never trigger a mass submission.
  if (absent.length > 50) throw new Error('Unexpected sitemap shrinkage. Check the deployment.');
  for (const path of absent) {
    const r = await fetch(ORIGIN + path, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(10000) });
    if ([301, 308, 404, 410].includes(r.status)) changed.push(path);
    else if (r.status >= 400) throw new Error(`Could not verify removed page: ${r.status}`);
  }
  await submit(changed.map(p => ORIGIN + p));
  if (!dryRun) {
    await mkdir('.indexnow', { recursive: true });
    await writeFile(STATE_FILE, JSON.stringify({ at: new Date().toISOString(), pages }));
  }
}
