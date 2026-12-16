// FCClub.gg only pulls new matches from EA when asked to: its club page sends
// this POST on every visit. Without it FCClub's archive (club and player
// matches) stays frozen at whenever someone last opened that page.
const UPDATE_URL = 'https://fcclub.gg/api/clubs/1546086/update';
const MIN_INTERVAL = 120000;
let lastAt = 0, inFlight;

// Best effort: never throws, at most one request per two minutes, and
// concurrent callers share the request in flight.
export function refreshFCClub(fetcher = fetch, now = Date.now) {
  if (inFlight) return inFlight;
  if (now() - lastAt < MIN_INTERVAL) return Promise.resolve();
  lastAt = now();
  inFlight = fetcher(UPDATE_URL, {
    method: 'POST',
    headers: { Accept: 'application/json', 'User-Agent': 'LavuksFK-Dashboard/1.0' },
    signal: AbortSignal.timeout(15000),
  }).then(response => response.arrayBuffer()).catch(() => {}).finally(() => { inFlight = undefined; });
  return inFlight;
}
