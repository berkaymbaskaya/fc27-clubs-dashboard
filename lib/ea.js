export const CLUB_ID = '1546086';
const platform = 'common-gen5';
const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  Accept: 'application/json',
  'Accept-Language': 'en-US,en;q=0.9',
  Origin: 'https://www.ea.com',
  Referer: 'https://www.ea.com/',
};
const matchQuery = type => `clubs/matches?platform=${platform}&clubIds=${CLUB_ID}&matchType=${type}&maxResultCount=10`;
const endpoints = {
  overall: `clubs/overallStats?platform=${platform}&clubIds=${CLUB_ID}`,
  members: `members/stats?platform=${platform}&clubId=${CLUB_ID}`,
  matches: matchQuery('leagueMatch'),
  playoffs: matchQuery('playoffMatch'),
  friendlies: matchQuery('friendlyMatch'),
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
    const data = {}, errors = [], updatedAtBySection = {};
    await Promise.all(Object.entries(endpoints).map(async ([key, path]) => {
      try {
        const response = await fetcher('https://proclubs.ea.com/api/fc/' + path, { headers, signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error('EA unavailable');
        const value = await response.json();
        if (!validSection(key, value)) throw new Error('Invalid EA response');
        data[key] = value;
        updatedAtBySection[key] = new Date(now()).toISOString();
      } catch { errors.push(key); }
    }));
    const value = { clubId: CLUB_ID, data, errors, updatedAtBySection, checkedAt: new Date(now()).toISOString() };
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
