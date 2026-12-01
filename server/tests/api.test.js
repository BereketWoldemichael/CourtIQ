const request = require('supertest');
const { createApp } = require('../src/app');
const { cache } = require('../src/espn');
const fx = (f) => require(`./fixtures/${f}`);

// Fake fetch that serves fixtures based on the ESPN URL
function fakeFetch(url) {
  const routes = [
    [/\/overview$/, 'overview.json'],
    [/\/athletes\/\d+$/, 'athlete.json'],
    [/\/roster$/, 'roster.json'],
    [/\/teams\?limit/, 'teams.json'],
    [/\/teams\/\d+$/, null],
    [/\/scoreboard/, 'scoreboard_ncaa.json'],
    [/\/standings$/, 'standings.json'],
    [/\/rankings$/, 'rankings.json'],
  ];
  const hit = routes.find(([re]) => re.test(url));
  if (!hit) return Promise.resolve({ ok: false, status: 404 });
  const body = hit[1] ? fx(hit[1]) : { team: { id: '7', displayName: 'Denver Nuggets', abbreviation: 'DEN', record: { items: [{ summary: '14-7' }] }, standingSummary: '2nd in Northwest Division' } };
  return Promise.resolve({ ok: true, status: 200, json: async () => body });
}

let app;
beforeEach(() => {
  cache.clear();
  app = createApp({ fetchImpl: jest.fn(fakeFetch) });
});

test('teams', async () => {
  const res = await request(app).get('/api/nba/teams');
  expect(res.status).toBe(200);
  expect(res.body.teams).toHaveLength(3);
});

test('team page includes record and roster', async () => {
  const res = await request(app).get('/api/nba/teams/7');
  expect(res.body.team).toMatchObject({ name: 'Denver Nuggets', record: '14-7' });
  expect(res.body.roster).toHaveLength(2);
});

test('player search across rosters', async () => {
  const res = await request(app).get('/api/nba/players/search?q=jok');
  expect(res.body.players[0]).toMatchObject({ id: '3112335', name: 'Nikola Jokic' });
  expect(res.body.players[0].team.abbreviation).toBeDefined();
});

test('player detail and compare', async () => {
  const p = await request(app).get('/api/nba/players/3112335');
  expect(p.body.player.season.values.pts).toBe(24.4);
  const c = await request(app).get('/api/nba/compare?a=3112335&b=3112335');
  expect(c.body.rows.length).toBeGreaterThan(5);
  expect(c.body.edges).toEqual({ a: 0, b: 0 });
});

test('compare needs two ids', async () => {
  const res = await request(app).get('/api/nba/compare?a=1');
  expect(res.status).toBe(400);
});

test('standings for NBA, rankings for NCAA', async () => {
  expect((await request(app).get('/api/nba/standings')).body.conferences).toHaveLength(2);
  expect((await request(app).get('/api/ncaa/rankings')).body.poll).toBe('AP Top 25');
  expect((await request(app).get('/api/ncaa/standings')).status).toBe(404);
});

test('scoreboard', async () => {
  const res = await request(app).get('/api/ncaa/scoreboard?date=20261201');
  expect(res.body.games).toHaveLength(2);
});

test('unknown league is a 404', async () => {
  const res = await request(app).get('/api/wnba/teams');
  expect(res.status).toBe(404);
  expect(res.body.error).toMatch(/Unknown league/);
});

test('responses are cached', async () => {
  const fetchImpl = jest.fn(fakeFetch);
  const a = createApp({ fetchImpl });
  await request(a).get('/api/nba/teams');
  await request(a).get('/api/nba/teams');
  expect(fetchImpl).toHaveBeenCalledTimes(1);
});
