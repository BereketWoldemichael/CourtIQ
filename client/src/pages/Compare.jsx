import { Link, useSearchParams } from 'react-router-dom';
import { fmt, useApi } from '../api.js';
import PlayerPicker from '../components/PlayerPicker.jsx';
import { ErrorBox, Headshot, Loading } from '../components/ui.jsx';
import { lazy, Suspense } from 'react';
const Player3D = lazy(() => import('../components/Player3D.jsx'));

function Side({ p, league, onClear }) {
  return (
    <div className="cside">
      <Headshot src={p.headshot} alt={p.name} size={110} />
      <Link to={`/${league}/players/${p.id}`} className="cname">{p.name}</Link>
      <div className="muted small">{[p.team?.abbreviation, p.position, p.season && `${p.season.values.gp} GP`].filter(Boolean).join(' · ')}</div>
      <button className="link" onClick={onClear}>Change</button>
    </div>
  );
}

export default function Compare({ league }) {
  const [params, setParams] = useSearchParams();
  const a = params.get('a');
  const b = params.get('b');
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v); else next.delete(k);
    setParams(next);
  };
  const both = a && b;
  const cmp = useApi(both ? `/${league}/compare?a=${a}&b=${b}` : null);
  const one = useApi(!both && (a || b) ? `/${league}/players/${a || b}` : null);

  const slot = (key, player) => (
    player ? <Side p={player} league={league} onClear={() => set(key, null)} /> : (
      <div className="cside empty">
        <PlayerPicker league={league} exclude={key === 'a' ? b : a} onPick={(p) => set(key, p.id)} placeholder={`Pick player ${key.toUpperCase()}`} />
      </div>
    )
  );

  const pa = both ? cmp.data?.a : a ? one.data?.player : null;
  const pb = both ? cmp.data?.b : b ? one.data?.player : null;
  const max = (r) => Math.max(r.a || 0, r.b || 0) || 1;

  return (
    <>
      <h1>Compare players</h1>
      <p className="muted">Pick two players to compare their {league === 'nba' ? 'NBA' : 'college'} season averages side by side.</p>
      {(cmp.error || one.error) && <ErrorBox message={cmp.error || one.error} />}
      <div className="compare-head">
        {slot('a', pa)}
        <div className="vs">VS</div>
        {slot('b', pb)}
      </div>
      {both && cmp.loading && <Loading />}
      {cmp.data && (
        <section className="card">
          <h2>Side by side, to scale</h2>
          <Suspense fallback={<div className="p3d" />}><Player3D players={[cmp.data.a, cmp.data.b].map((p) => ({ id: p.id, name: p.name, height: p.height, headshot: p.headshot, jersey: p.jersey, color: p.team?.color, altColor: p.team?.altColor }))} /></Suspense>
        </section>
      )}
      {cmp.data && (
        <section className="card">
          <div className="edges">
            <span className={cmp.data.edges.a > cmp.data.edges.b ? 'lead' : ''}>{cmp.data.a.name.split(' ').slice(-1)} leads {cmp.data.edges.a}</span>
            <span className="muted small">categories</span>
            <span className={cmp.data.edges.b > cmp.data.edges.a ? 'lead' : ''}>{cmp.data.b.name.split(' ').slice(-1)} leads {cmp.data.edges.b}</span>
          </div>
          {cmp.data.rows.map((r) => (
            <div key={r.key} className="crow">
              <b className={r.leader === 'a' ? 'lead' : ''}>{fmt(r.a, r.key)}</b>
              <div className="cbar left"><div style={{ width: `${((r.a || 0) / max(r)) * 100}%` }} className={r.leader === 'a' ? 'lead' : ''} /></div>
              <span className="clabel">{r.label}</span>
              <div className="cbar"><div style={{ width: `${((r.b || 0) / max(r)) * 100}%` }} className={r.leader === 'b' ? 'lead' : ''} /></div>
              <b className={r.leader === 'b' ? 'lead' : ''}>{fmt(r.b, r.key)}</b>
            </div>
          ))}
          <p className="muted small">Turnovers: lower is better. Minutes are shown for context and don’t count toward the lead.</p>
        </section>
      )}
    </>
  );
}
