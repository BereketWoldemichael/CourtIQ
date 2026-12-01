import { Link, useParams } from 'react-router-dom';
import { fmt, useApi } from '../api.js';
import { ErrorBox, Headshot, Loading, Logo } from '../components/ui.jsx';
import { lazy, Suspense } from 'react';
const Player3D = lazy(() => import('../components/Player3D.jsx'));

const MAIN = ['pts', 'reb', 'ast', 'stl', 'blk'];
const SHOOT = ['fgPct', 'threePct', 'ftPct'];
const LABEL = { pts: 'PTS', reb: 'REB', ast: 'AST', stl: 'STL', blk: 'BLK', fgPct: 'FG%', threePct: '3P%', ftPct: 'FT%', min: 'MIN', tov: 'TOV', gp: 'GP' };

export default function Player({ league }) {
  const { id } = useParams();
  const { data, error, loading } = useApi(`/${league}/players/${id}`);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const p = data.player;
  const s = p.season?.values;
  const c = p.career?.values;

  return (
    <>
      <section className="hero" style={{ '--tc': p.team?.color || '#33415c' }}>
        <Headshot src={p.headshot} alt={p.name} size={140} />
        <div>
          <h1>{p.name}</h1>
          <div className="hero-meta">
            {p.team && <Link to={`/${league}/teams/${p.team.id}`} className="tcell light"><Logo src={p.team.logo} size={22} />{p.team.name}</Link>}
            <span>{[p.jersey, p.position, p.height, p.weight, p.age && `Age ${p.age}`, p.experience].filter(Boolean).join(' · ')}</span>
          </div>
          <Link className="btn" to={`/${league}/compare?a=${p.id}`}>Compare with another player</Link>
        </div>
      </section>

      <section className="card">
        <h2>3D model</h2>
        <Suspense fallback={<div className="p3d" />}><Player3D players={[{ id: p.id, name: p.name, height: p.height, headshot: p.headshot, jersey: p.jersey, color: p.team?.color, altColor: p.team?.altColor }]} /></Suspense>
      </section>

      {!s ? (
        <p className="muted pad">No stats yet for this season.</p>
      ) : (
        <>
          <h2 className="sec-title">{p.season.label} averages · {s.gp} games</h2>
          <div className="statline">
            {MAIN.map((k) => <div key={k} className="stat"><b>{fmt(s[k], k)}</b><span>{LABEL[k]}</span></div>)}
          </div>
          <div className="two">
            <section className="card">
              <h2>Shooting</h2>
              {SHOOT.map((k) => (
                <div key={k} className="bar-row">
                  <span>{LABEL[k]}</span>
                  <div className="bar"><div style={{ width: `${Math.min(s[k] || 0, 100)}%` }} /></div>
                  <b>{fmt(s[k], k)}</b>
                </div>
              ))}
            </section>
            {c && (
              <section className="card">
                <h2>This season vs career</h2>
                <table>
                  <thead><tr><th>Stat</th><th className="num">Season</th><th className="num">Career</th><th className="num">Change</th></tr></thead>
                  <tbody>
                    {[...MAIN, ...SHOOT, 'min'].map((k) => {
                      const d = s[k] != null && c[k] != null ? s[k] - c[k] : null;
                      const better = k === 'tov' ? d < 0 : d > 0;
                      return (
                        <tr key={k}>
                          <td>{LABEL[k]}</td>
                          <td className="num">{fmt(s[k], k)}</td>
                          <td className="num muted">{fmt(c[k], k)}</td>
                          <td className={`num ${d == null || Math.abs(d) < 0.05 ? 'muted' : better ? 'up' : 'down'}`}>{d == null ? '–' : `${d > 0 ? '+' : ''}${d.toFixed(1)}`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </section>
            )}
          </div>
        </>
      )}
    </>
  );
}
