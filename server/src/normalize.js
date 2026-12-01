// Turn ESPN's large, nested responses into small, predictable objects for the UI.

const hex = (c) => (c ? `#${c}` : null);
const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

function teamFrom(t) {
  if (!t) return null;
  return {
    id: String(t.id),
    name: t.displayName || [t.location, t.name].filter(Boolean).join(' '),
    shortName: t.shortDisplayName || t.name || t.displayName,
    abbreviation: t.abbreviation,
    color: hex(t.color),
    altColor: hex(t.alternateColor),
    logo: t.logo || t.logos?.[0]?.href || null,
  };
}

function normalizeTeams(data) {
  const list = data?.sports?.[0]?.leagues?.[0]?.teams || [];
  return list.map((x) => teamFrom(x.team)).sort((a, b) => a.name.localeCompare(b.name));
}

function normalizeTeam(data) {
  const t = data?.team || {};
  return {
    ...teamFrom(t),
    record: t.record?.items?.[0]?.summary || null,
    standing: t.standingSummary || null,
  };
}

function normalizeRoster(data) {
  return (data?.athletes || []).map((a) => ({
    id: String(a.id),
    name: a.fullName || a.displayName,
    position: a.position?.abbreviation || null,
    jersey: a.jersey || null,
    height: a.displayHeight || null,
    weight: a.displayWeight || null,
    age: a.age ?? null,
    experience: a.experience?.displayValue || (a.experience?.years != null ? `${a.experience.years} yr` : null),
    college: typeof a.college === 'string' ? a.college : a.college?.name || null,
    headshot: a.headshot?.href || null,
  }));
}

// ESPN uses slightly different stat names for NBA and college; map both to one key.
const STAT_ALIASES = {
  gamesPlayed: 'gp',
  avgMinutes: 'min',
  avgPoints: 'pts',
  avgRebounds: 'reb',
  avgAssists: 'ast',
  avgSteals: 'stl',
  avgBlocks: 'blk',
  avgTurnovers: 'tov',
  avgFouls: 'pf',
  fieldGoalPct: 'fgPct',
  threePointPct: 'threePct',
  threePointFieldGoalPct: 'threePct',
  freeThrowPct: 'ftPct',
};

const STAT_LABELS = {
  gp: 'Games', min: 'Minutes', pts: 'Points', reb: 'Rebounds', ast: 'Assists', stl: 'Steals',
  blk: 'Blocks', tov: 'Turnovers', pf: 'Fouls', fgPct: 'FG%', threePct: '3P%', ftPct: 'FT%',
};

function normalizeStats(overview) {
  const s = overview?.statistics;
  if (!s?.names || !s?.splits) return [];
  return s.splits.map((split) => {
    const values = {};
    s.names.forEach((name, i) => {
      const key = STAT_ALIASES[name];
      if (key) values[key] = num(split.stats[i]);
    });
    return { label: split.displayName, values };
  });
}

function normalizePlayer(info, overview) {
  const a = info?.athlete || {};
  const splits = normalizeStats(overview);
  return {
    id: String(a.id),
    name: a.displayName || a.fullName,
    position: a.position?.abbreviation || null,
    jersey: a.displayJersey || (a.jersey ? `#${a.jersey}` : null),
    height: a.displayHeight || null,
    weight: a.displayWeight || null,
    age: a.age ?? null,
    experience: a.displayExperience || null,
    headshot: a.headshot?.href || null,
    team: teamFrom(a.team),
    season: splits[0] || null, // current season (first split)
    career: splits.find((x) => /career/i.test(x.label)) || null,
    splits,
  };
}

function normalizeScoreboard(data) {
  return (data?.events || []).map((e) => {
    const comp = e.competitions?.[0] || {};
    const side = (c) => ({
      team: teamFrom(c.team),
      score: c.score != null && e.status?.type?.state !== 'pre' ? Number(c.score) : null,
      winner: !!c.winner,
      record: c.records?.find((r) => r.type === 'total')?.summary || null,
      rank: c.curatedRank?.current && c.curatedRank.current < 99 ? c.curatedRank.current : null,
    });
    const cs = comp.competitors || [];
    return {
      id: String(e.id),
      date: e.date,
      state: e.status?.type?.state || 'pre', // pre | in | post
      detail: e.status?.type?.shortDetail || '',
      home: side(cs.find((c) => c.homeAway === 'home') || {}),
      away: side(cs.find((c) => c.homeAway === 'away') || {}),
    };
  });
}

function normalizeStandings(data) {
  return (data?.children || []).map((conf) => ({
    name: conf.name,
    teams: (conf.standings?.entries || [])
      .map((en) => {
        const stat = (n) => en.stats?.find((s) => s.name === n);
        return {
          team: teamFrom({ ...en.team, logo: en.team?.logos?.[0]?.href }),
          wins: stat('wins')?.value ?? 0,
          losses: stat('losses')?.value ?? 0,
          pct: stat('winPercent')?.displayValue || null,
          gamesBehind: stat('gamesBehind')?.displayValue || '-',
          streak: stat('streak')?.displayValue || null,
          last10: en.stats?.find((s) => s.name === 'Last Ten Games' || s.abbreviation === 'L10')?.displayValue || null,
          diff: stat('differential')?.displayValue || null,
          seed: stat('playoffSeed')?.value ?? null,
        };
      })
      .sort((a, b) => (a.seed ?? 99) - (b.seed ?? 99)),
  }));
}

function normalizeRankings(data) {
  const poll = (data?.rankings || []).find((r) => /AP/i.test(r.name)) || data?.rankings?.[0];
  if (!poll) return { poll: null, teams: [] };
  return {
    poll: poll.name,
    teams: (poll.ranks || []).map((r) => ({
      rank: r.current,
      previous: r.previous || null,
      points: r.points ?? null,
      record: r.recordSummary || null,
      team: teamFrom({ ...r.team, displayName: [r.team?.location, r.team?.name].filter(Boolean).join(' ') }),
    })),
  };
}

// Side-by-side comparison of two players' current-season averages.
// Lower is better for turnovers and fouls.
const COMPARE_KEYS = ['pts', 'reb', 'ast', 'stl', 'blk', 'fgPct', 'threePct', 'ftPct', 'min', 'tov'];
const LOWER_IS_BETTER = new Set(['tov', 'pf']);

function compare(p1, p2) {
  const a = p1.season?.values || {};
  const b = p2.season?.values || {};
  let edgeA = 0;
  let edgeB = 0;
  const rows = COMPARE_KEYS.map((key) => {
    const va = a[key] ?? null;
    const vb = b[key] ?? null;
    let leader = null;
    if (va != null && vb != null && va !== vb) {
      const aWins = LOWER_IS_BETTER.has(key) ? va < vb : va > vb;
      leader = aWins ? 'a' : 'b';
      if (key !== 'min') aWins ? edgeA++ : edgeB++; // minutes is context, not a "win"
    }
    return { key, label: STAT_LABELS[key], a: va, b: vb, leader };
  });
  return { rows, edges: { a: edgeA, b: edgeB } };
}

module.exports = {
  normalizeTeams, normalizeTeam, normalizeRoster, normalizePlayer, normalizeStats,
  normalizeScoreboard, normalizeStandings, normalizeRankings, compare, STAT_LABELS, teamFrom,
};
