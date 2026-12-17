// Fetches EA Pro Clubs data for lavuks.club. EA rejects requests sent by the
// site's Workers runtime (workerd) but accepts Node's own fetch from the same
// server, so lib/ea.js asks this proxy first.
//
// Listens on localhost only and forwards only Lavuks FK's own EA endpoints.
// On the server it runs as the lavuks-ea-proxy systemd service:
//   node scripts/ea-proxy.mjs        (PORT defaults to 8792)
import { createServer } from 'node:http';

const PORT = Number(process.env.PORT || 8792);
const CLUB_ID = '1546086';
const ALLOWED = new Set(['clubs/overallStats', 'members/stats', 'clubs/matches']);
const HEADERS = { Accept: 'application/json', Origin: 'https://www.ea.com', Referer: 'https://www.ea.com/' };

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const path = url.pathname.replace(/^\/api\/fc\//, '');
  const club = url.searchParams.get('clubIds') ?? url.searchParams.get('clubId');
  if (req.method !== 'GET' || !ALLOWED.has(path) || club !== CLUB_ID) {
    res.writeHead(400).end();
    return;
  }
  try {
    const response = await fetch(`https://proclubs.ea.com/api/fc/${path}${url.search}`, { headers: HEADERS, signal: AbortSignal.timeout(15000) });
    res.writeHead(response.status, { 'Content-Type': response.headers.get('content-type') || 'application/json' });
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch {
    res.writeHead(502).end();
  }
}).listen(PORT, '127.0.0.1', () => console.log(`EA proxy listening on 127.0.0.1:${PORT}`));
