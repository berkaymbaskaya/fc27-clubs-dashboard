// Adds the club's latest friendly matches from EA to public/data.json.
// EA refuses requests from the lavuks.club server, so run this by hand on a
// home PC, where EA answers normally:
//
//   node scripts/refresh-friendlies.mjs          update public/data.json only
//   node scripts/refresh-friendlies.mjs --push   also commit and push to main
//
// Needs Node 18 or newer. Pushing to main deploys lavuks.club within a minute.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const CLUB_ID = '1546086';
const DATA = fileURLToPath(new URL('../public/data.json', import.meta.url));
const URL_EA = `https://proclubs.ea.com/api/fc/clubs/matches?platform=common-gen5&clubIds=${CLUB_ID}&matchType=friendlyMatch&maxResultCount=10`;

const push = process.argv.includes('--push');
const git = (...args) => execFileSync('git', args, { stdio: 'inherit' });
if (push) git('pull', '--ff-only', 'origin', 'main');

const response = await fetch(URL_EA, {
  headers: { Accept: 'application/json', Origin: 'https://www.ea.com', Referer: 'https://www.ea.com/' },
  signal: AbortSignal.timeout(15000),
});
if (!response.ok) {
  console.error(`EA answered ${response.status}. Nothing was changed.`);
  process.exit(1);
}
const fresh = await response.json();
const valid = Array.isArray(fresh) && fresh.every(m =>
  typeof m.matchId === 'string' && Number.isFinite(Number(m.timestamp)) && m.clubs?.[CLUB_ID] && Object.keys(m.clubs).length === 2);
if (!valid) {
  console.error('EA sent something that does not look like a match list. Nothing was changed.');
  process.exit(1);
}

const data = JSON.parse(readFileSync(DATA, 'utf8'));
const before = new Set((data.friendlies || []).map(m => m.matchId));
const added = fresh.filter(m => !before.has(m.matchId));
data.friendlies = [...new Map([...(data.friendlies || []), ...fresh].map(m => [m.matchId, m])).values()]
  .sort((a, b) => b.timestamp - a.timestamp);
const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
data.friendliesFetchedAt = now;
data.eaUpdatedAtBySection = { ...(data.eaUpdatedAtBySection || {}), friendlies: now };
writeFileSync(DATA, JSON.stringify(data) + '\n');
console.log(`EA returned ${fresh.length} friendlies; ${added.length} new. public/data.json now has ${data.friendlies.length}.`);

if (push) {
  git('add', 'public/data.json');
  try {
    git('commit', '-m', `Refresh friendlies from EA (${added.length} new)`);
  } catch {
    console.log('Nothing to commit.');
    process.exit(0);
  }
  git('push', 'origin', 'HEAD:main');
  console.log('Pushed. lavuks.club deploys it within about a minute.');
}
