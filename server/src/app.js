const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const espn = require('./espn');
const n = require('./normalize');

function createApp({ fetchImpl } = {}) {
  const get = (url, ttl) => espn.getJson(url, ttl, fetchImpl);
  const app = express();
  app.use(cors());

  const league = (req) => {
    const l = String(req.params.league || '').toLowerCase();
    espn.urls.teams(l); // throws 404 for unknown leagues
    return l;
  };

  async function loadPlayer(l, id) {
    const [info, overview] = await Promise.all([
      get(espn.urls.athlete(l, id), 3600),
      get(espn.urls.overview(l, id), 900).catch(() => null), // some players have no stats yet
    ]);
    return n.normalizePlayer(info, overview);
  }

  // Player search: NBA searches every roster; NCAA searches the AP Top 25 rosters.
  async function playerIndex(l) {
    let teams;
    if (l === 'nba') teams = n.normalizeTeams(await get(espn.urls.teams(l), 86400));
    else teams = n.normalizeRankings(await get(espn.urls.rankings(l), 3600)).teams.map((r) => r.team);
    const rosters = await Promise.all(
      teams.map((t) =>
        get(espn.urls.roster(l, t.id), 21600)
          .then((r) => n.normalizeRoster(r).map((p) => ({ ...p, team: { id: t.id, name: t.name, abbreviation: t.abbreviation, logo: t.logo } })))
          .catch(() => [])
      )
    );
    return rosters.flat();
  }

  app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

  app.get('/api/:league/teams', async (req, res) => {
    const l = league(req);
    res.json({ teams: n.normalizeTeams(await get(espn.urls.teams(l), 86400)) });
  });

  app.get('/api/:league/teams/:id', async (req, res) => {
    const l = league(req);
    const [team, roster] = await Promise.all([
      get(espn.urls.team(l, req.params.id), 1800),
      get(espn.urls.roster(l, req.params.id), 21600),
    ]);
    res.json({ team: n.normalizeTeam(team), roster: n.normalizeRoster(roster) });
  });

  app.get('/api/:league/players/search', async (req, res) => {
    const l = league(req);
    const q = String(req.query.q || '').trim().toLowerCase();
    if (q.length < 2) return res.json({ players: [] });
    const all = await playerIndex(l);
    const players = all
      .filter((p) => p.name.toLowerCase().includes(q))
      .sort((a, b) => a.name.toLowerCase().indexOf(q) - b.name.toLowerCase().indexOf(q))
      .slice(0, 12);
    res.json({ players });
  });

  app.get('/api/:league/players/:id', async (req, res) => {
    res.json({ player: await loadPlayer(league(req), req.params.id) });
  });

  app.get('/api/:league/compare', async (req, res) => {
    const l = league(req);
    const { a, b } = req.query;
    if (!a || !b) return res.status(400).json({ error: 'Pass two player ids: ?a=...&b=...' });
    const [pa, pb] = await Promise.all([loadPlayer(l, a), loadPlayer(l, b)]);
    res.json({ a: pa, b: pb, ...n.compare(pa, pb) });
  });

  app.get('/api/:league/scoreboard', async (req, res) => {
    const l = league(req);
    const date = /^\d{8}$/.test(req.query.date || '') ? req.query.date : undefined;
    res.json({ date: date || null, games: n.normalizeScoreboard(await get(espn.urls.scoreboard(l, date), 60)) });
  });

  app.get('/api/:league/standings', async (req, res) => {
    const l = league(req);
    if (l !== 'nba') return res.status(404).json({ error: 'Standings are available for the NBA. Use /api/ncaa/rankings for college.' });
    res.json({ conferences: n.normalizeStandings(await get(espn.urls.standings(l), 900)) });
  });

  app.get('/api/:league/rankings', async (req, res) => {
    const l = league(req);
    if (l !== 'ncaa') return res.status(404).json({ error: 'Rankings are available for NCAA.' });
    res.json(n.normalizeRankings(await get(espn.urls.rankings(l), 3600)));
  });

  // In production, serve the built React app from ../client/dist
  const dist = path.join(__dirname, '..', '..', 'client', 'dist');
  if (fs.existsSync(dist)) {
    app.use(express.static(dist));
    app.get(/^(?!\/api\/).*/, (req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (!err.status || err.status >= 500) console.error(err.message);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
  });
  return app;
}

module.exports = { createApp };
