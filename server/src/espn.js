// Thin client for ESPN's public JSON endpoints with a small in-memory cache,
// so we don't hit ESPN on every page view.
const LEAGUES = { nba: 'nba', ncaa: 'mens-college-basketball' };
const SITE = 'https://site.api.espn.com/apis/site/v2/sports/basketball';
const WEB = 'https://site.web.api.espn.com/apis/common/v3/sports/basketball';
const STANDINGS = 'https://site.api.espn.com/apis/v2/sports/basketball';

const cache = new Map();

function leaguePath(league) {
  const p = LEAGUES[league];
  if (!p) {
    const err = new Error(`Unknown league "${league}". Use nba or ncaa.`);
    err.status = 404;
    throw err;
  }
  return p;
}

async function getJson(url, ttlSeconds = 300, fetchImpl = globalThis.fetch) {
  const hit = cache.get(url);
  if (hit && hit.expires > Date.now()) return hit.data;
  const res = await fetchImpl(url, { headers: { 'User-Agent': 'CourtIQ/1.0' } });
  if (!res.ok) {
    const err = new Error(res.status === 404 ? 'Not found' : `ESPN request failed (${res.status})`);
    err.status = res.status === 404 ? 404 : 502;
    throw err;
  }
  const data = await res.json();
  cache.set(url, { data, expires: Date.now() + ttlSeconds * 1000 });
  return data;
}

const urls = {
  teams: (l) => `${SITE}/${leaguePath(l)}/teams?limit=500`,
  team: (l, id) => `${SITE}/${leaguePath(l)}/teams/${encodeURIComponent(id)}`,
  roster: (l, id) => `${SITE}/${leaguePath(l)}/teams/${encodeURIComponent(id)}/roster`,
  athlete: (l, id) => `${WEB}/${leaguePath(l)}/athletes/${encodeURIComponent(id)}`,
  overview: (l, id) => `${WEB}/${leaguePath(l)}/athletes/${encodeURIComponent(id)}/overview`,
  scoreboard: (l, date) => `${SITE}/${leaguePath(l)}/scoreboard${date ? `?dates=${date}` : ''}${l === 'ncaa' ? `${date ? '&' : '?'}groups=50&limit=200` : ''}`,
  standings: (l) => `${STANDINGS}/${leaguePath(l)}/standings`,
  rankings: (l) => `${SITE}/${leaguePath(l)}/rankings`,
};

module.exports = { getJson, urls, LEAGUES, cache };
