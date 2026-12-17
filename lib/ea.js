import { refreshFCClub } from './fcclub-refresh.js';

export const CLUB_ID = '1546086';
const platform = 'common-gen5';
const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  Origin: 'https://www.ea.com',
  Referer: 'https://www.ea.com/',
};
// EA rejects requests from the Workers runtime, so try the server's Node proxy
// (scripts/ea-proxy.mjs) first, then EA directly, then FCClub.gg below.
const EA_BASES = ['http://127.0.0.1:8792/api/fc/', 'https://proclubs.ea.com/api/fc/'];
async function eaGet(fetcher, path) {
  for (const base of EA_BASES) {
    try {
      const response = await fetcher(base + path, { headers, signal: AbortSignal.timeout(15000) });
      if (response.ok) return await response.json();
    } catch {}
  }
  throw new Error('EA unavailable');
}
const matchQuery = type => `clubs/matches?platform=${platform}&clubIds=${CLUB_ID}&matchType=${type}&maxResultCount=10`;
const endpoints = {
  overall: `clubs/overallStats?platform=${platform}&clubIds=${CLUB_ID}`,
  members: `members/stats?platform=${platform}&clubId=${CLUB_ID}`,
  matches: matchQuery('leagueMatch'),
  playoffs: matchQuery('playoffMatch'),
  friendlies: matchQuery('friendlyMatch'),
};

// FCClub.gg mirrors EA's Pro Clubs data. When EA can't be reached, each
// section falls back to FCClub.gg, converted to the shape EA returns.
const fcHeaders = { Accept: 'application/json', 'User-Agent': 'LavuksFK-Dashboard/1.0' };
const DETAIL_NUMBERS = new Set(['clubId', 'regionId', 'teamId']);
// EA sends stats as strings; FCClub.gg sends numbers.
const eaStrings = (value, keep = new Set()) => {
  if (Array.isArray(value)) return value.map(v => eaStrings(v));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, keep.has(k) ? v : k === 'details' ? eaStrings(v, DETAIL_NUMBERS) : eaStrings(v)]));
  return typeof value === 'number' ? String(value) : value;
};
const OVERALL_KEYS = ['bestDivision', 'gamesPlayed', 'gamesPlayedPlayoff', 'goals', 'goalsAgainst', 'promotions', 'relegations', 'losses', 'ties', 'wins', 'skillRating', 'reputationtier', 'currentDivision'];
const MEMBER_DROP = new Set(['_id', 'clubId', 'platform', 'power', 'lastResults']);
const toEAMatch = m => ({
  matchId: String(m.matchId ?? m._id),
  timestamp: Number(m.timestamp),
  timeAgo: m.timeAgo,
  clubs: eaStrings(m.clubs),
  players: eaStrings(m.players),
  aggregate: m.aggregate,
});
const fcMatches = (type, matchType) => async fetcher => {
  const body = await fcGet(fetcher, `clubs/${CLUB_ID}/matches?type=${type}&limit=10`);
  return (body.results || []).filter(m => m.clubs?.[CLUB_ID]?.matchType == matchType).map(toEAMatch);
};
async function fcGet(fetcher, path) {
  const response = await fetcher('https://fcclub.gg/api/' + path, { headers: fcHeaders, signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('FCClub unavailable');
  return response.json();
}
const fallbacks = {
  overall: async fetcher => {
    const { club } = await fcGet(fetcher, `clubs/${CLUB_ID}`);
    if (!club) throw new Error('No club');
    return [{ clubId: CLUB_ID, ...eaStrings(Object.fromEntries(OVERALL_KEYS.filter(k => k in club).map(k => [k, club[k]]))) }];
  },
  members: async fetcher => {
    const body = await fcGet(fetcher, `clubs/${CLUB_ID}/members`);
    const positionCount = { midfielder: 0, goalkeeper: 0, forward: 0, defender: 0 };
    const members = (body.results || []).map(p => {
      if (p.favoritePosition in positionCount) positionCount[p.favoritePosition]++;
      return eaStrings(Object.fromEntries(Object.entries(p).filter(([k]) => !MEMBER_DROP.has(k))));
    });
    return { members, positionCount };
  },
  matches: fcMatches('league', 1),
  playoffs: fcMatches('playoff', 3),
  // FCClub.gg does not offer friendlies, so they stay EA-only.
};
export function validSection(key, data) {
  if (key === 'overall') return Array.isArray(data) && data.length > 0 && data.every(s => String(s.clubId) === CLUB_ID && Number.isFinite(Number(s.gamesPlayed)));
  if (key === 'members') return Array.isArray(data?.members) && data.members.every(p => typeof p.name === 'string');
  return Array.isArray(data) && data.every(m => typeof m.matchId === 'string' && Number.isFinite(Number(m.timestamp)) && m.clubs?.[CLUB_ID] && Object.keys(m.clubs).length === 2);
}
// Cache and in-flight coalescing limit EA traffic across visitors. No durable archive.
export function createEAHandler(fetcher = fetch, now = Date.now) {
  let cached, inFlight;
  async function collect() {
    const data = {}, errors = [], updatedAtBySection = {}, sources = {};
    const store = (key, value, source) => {
      if (!validSection(key, value)) throw new Error('Invalid response');
      data[key] = value;
      sources[key] = source;
      updatedAtBySection[key] = new Date(now()).toISOString();
    };
    await Promise.all(Object.entries(endpoints).map(async ([key, path]) => {
      try {
        store(key, await eaGet(fetcher, path), 'EA');
      } catch {
        try {
          if (!fallbacks[key]) throw new Error('No fallback');
          await refreshFCClub(fetcher, now);
          store(key, await fallbacks[key](fetcher), 'FCClub.gg');
        } catch { errors.push(key); }
      }
    }));
    const value = { clubId: CLUB_ID, data, errors, sources, updatedAtBySection, checkedAt: new Date(now()).toISOString() };
    cached = { value, expires: now() + (errors.length ? 30000 : 120000) };
    return value;
  }
  return async function handleEA() {
    if (!cached || now() >= cached.expires) {
      if (!inFlight) inFlight = collect().finally(() => { inFlight = undefined; });
      await inFlight;
    }
    return new Response(JSON.stringify(cached.value), {
      status: Object.keys(cached.value.data).length ? 200 : 503,
      headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
    });
  };
}
export const handleEA = createEAHandler();
