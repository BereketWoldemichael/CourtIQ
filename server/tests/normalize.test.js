const n = require('../src/normalize');
const fx = (f) => require(`./fixtures/${f}`);

test('teams are sorted with colors and logos', () => {
  const teams = n.normalizeTeams(fx('teams.json'));
  expect(teams.map((t) => t.abbreviation)).toEqual(['ATL', 'BOS', 'DEN']);
  expect(teams[0]).toMatchObject({ id: '1', name: 'Atlanta Hawks', color: '#c8102e', logo: expect.stringContaining('atl.png') });
});

test('roster handles college objects and missing college', () => {
  const r = n.normalizeRoster(fx('roster.json'));
  expect(r[0]).toMatchObject({ name: 'Marvin Bagley III', position: 'F', college: 'Duke', experience: '9 yr' });
  expect(r[1].college).toBeNull();
});

test('player combines info with season and career averages', () => {
  const p = n.normalizePlayer(fx('athlete.json'), fx('overview.json'));
  expect(p).toMatchObject({ name: 'Nikola Jokic', position: 'C', jersey: '#15' });
  expect(p.team.abbreviation).toBe('DEN');
  expect(p.season.label).toBe('Regular Season');
  expect(p.season.values).toMatchObject({ gp: 19, pts: 24.4, reb: 11.1, ast: 8.8, threePct: 32.1 });
  expect(p.career.values.gp).toBe(829);
});

test('college stat names map to the same keys as NBA', () => {
  const [season] = n.normalizeStats(fx('overview_ncaa.json'));
  expect(season.values.threePct).toBe(38);
  expect(season.values.pts).toBe(17.9);
});

test('player without stats still loads', () => {
  const p = n.normalizePlayer(fx('athlete.json'), null);
  expect(p.season).toBeNull();
  expect(p.splits).toEqual([]);
});

test('scoreboard: scores only after tip-off, ranks only for Top 25', () => {
  const games = n.normalizeScoreboard(fx('scoreboard_ncaa.json'));
  expect(games[0]).toMatchObject({ state: 'post', detail: 'Final' });
  expect(games[0].home).toMatchObject({ score: 81, winner: true, rank: 15, record: '8-1' });
  expect(games[0].away.rank).toBeNull();
  expect(games[1].home.score).toBeNull();
});

test('standings sorted by seed with streak and last 10', () => {
  const [east, west] = n.normalizeStandings(fx('standings.json'));
  expect(east.name).toBe('Eastern Conference');
  expect(east.teams.map((t) => t.team.abbreviation)).toEqual(['CLE', 'MIL']);
  expect(east.teams[0]).toMatchObject({ wins: 16, losses: 5, pct: '.762', streak: 'W4', last10: '8-2' });
  expect(west.teams).toEqual([]);
});

test('rankings use the AP poll', () => {
  const r = n.normalizeRankings(fx('rankings.json'));
  expect(r.poll).toBe('AP Top 25');
  expect(r.teams[0]).toMatchObject({ rank: 1, record: '8-0', points: 1497 });
  expect(r.teams[0].team.name).toBe('Houston Cougars');
});

test('compare counts edges and treats turnovers as lower-is-better', () => {
  const mk = (v) => ({ season: { values: v } });
  const out = n.compare(mk({ pts: 30, reb: 5, tov: 4, min: 36 }), mk({ pts: 25, reb: 9, tov: 2, min: 30 }));
  const row = (k) => out.rows.find((r) => r.key === k);
  expect(row('pts').leader).toBe('a');
  expect(row('reb').leader).toBe('b');
  expect(row('tov').leader).toBe('b');
  expect(row('ast').leader).toBeNull();
  expect(out.edges).toEqual({ a: 1, b: 2 }); // minutes not counted
});
