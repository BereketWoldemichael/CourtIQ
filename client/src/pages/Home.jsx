import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi, ymd } from '../api.js';
import { ErrorBox, Loading, Logo } from '../components/ui.jsx';

function GameCard({ g, league }) {
  const row = (s) => (
    <div className={`gside ${g.state === 'post' && s.winner ? 'win' : ''}`}>
      <Link to={`/${league}/teams/${s.team?.id}`} className="gteam">
        <Logo src={s.team?.logo} size={26} />
        {s.rank && <span className="rank">{s.rank}</span>}
        <span>{s.team?.shortName || s.team?.name}</span>
        {s.record && <span className="muted small">{s.record}</span>}
      </Link>
      <b className="gscore">{s.score ?? ''}</b>
    </div>
  );
  return (
    <div className="game">
      <div className={`gstatus ${g.state}`}>{g.state === 'in' ? '● ' : ''}{g.detail}</div>
      {row(g.away)}
      {row(g.home)}
    </div>
  );
}

function Standings() {
  const { data, error, loading } = useApi('/nba/standings');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  return data.conferences.map((c) => (
    <section key={c.name} className="card">
      <h2>{c.name}</h2>
      <div className="scroll">
        <table>
          <thead><tr><th>#</th><th>Team</th><th className="num">W</th><th className="num">L</th><th className="num">PCT</th><th className="num">GB</th><th className="num">L10</th><th className="num">STRK</th></tr></thead>
          <tbody>
            {c.teams.map((t, i) => (
              <tr key={t.team.id} className={i === 5 || i === 9 ? 'cut' : ''}>
                <td className="muted">{i + 1}</td>
                <td><Link to={`/nba/teams/${t.team.id}`} className="tcell"><Logo src={t.team.logo} size={22} />{t.team.abbreviation}</Link></td>
                <td className="num">{t.wins}</td><td className="num">{t.losses}</td><td className="num">{t.pct}</td>
                <td className="num">{t.gamesBehind}</td><td className="num">{t.last10}</td><td className="num">{t.streak}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Lines mark the playoff (top 6) and play-in (7–10) cutoffs.</p>
    </section>
  ));
}

function Rankings() {
  const { data, error, loading } = useApi('/ncaa/rankings');
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  return (
    <section className="card">
      <h2>{data.poll || 'Rankings'}</h2>
      <table>
        <thead><tr><th>#</th><th>Team</th><th className="num">Record</th><th className="num">Move</th></tr></thead>
        <tbody>
          {data.teams.map((r) => {
            const move = r.previous ? r.previous - r.rank : null;
            return (
              <tr key={r.team.id}>
                <td><b>{r.rank}</b></td>
                <td><Link to={`/ncaa/teams/${r.team.id}`} className="tcell"><Logo src={r.team.logo} size={22} />{r.team.name}</Link></td>
                <td className="num">{r.record}</td>
                <td className={`num ${move > 0 ? 'up' : move < 0 ? 'down' : 'muted'}`}>{move == null ? 'new' : move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : '–'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export default function Home({ league }) {
  const [day, setDay] = useState(() => new Date());
  const shift = (n) => setDay((d) => new Date(d.getTime() + n * 86400000));
  const { data, error, loading } = useApi(`/${league}/scoreboard?date=${ymd(new Date(day.getTime() - day.getTimezoneOffset() * 60000))}`);
  const label = day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

  return (
    <div className="home">
      <div>
        <div className="row-between">
          <h1>{league === 'nba' ? 'NBA' : 'College'} scores</h1>
          <div className="daynav">
            <button onClick={() => shift(-1)} aria-label="Previous day">‹</button>
            <span>{label}</span>
            <button onClick={() => shift(1)} aria-label="Next day">›</button>
          </div>
        </div>
        {loading && <Loading />}
        {error && <ErrorBox message={error} />}
        {data && !data.games.length && <p className="muted pad">No games on this day.</p>}
        <div className="games">{data?.games.map((g) => <GameCard key={g.id} g={g} league={league} />)}</div>
      </div>
      <aside>{league === 'nba' ? <Standings /> : <Rankings />}</aside>
    </div>
  );
}
