import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApi } from '../api.js';
import { ErrorBox, Loading, Logo } from '../components/ui.jsx';

export default function Teams({ league }) {
  const { data, error, loading } = useApi(`/${league}/teams`);
  const [q, setQ] = useState('');
  const teams = (data?.teams || []).filter((t) => t.name.toLowerCase().includes(q.toLowerCase()) || t.abbreviation?.toLowerCase() === q.toLowerCase());

  return (
    <>
      <div className="row-between">
        <h1>{league === 'nba' ? 'NBA teams' : 'Division I teams'}</h1>
        <input className="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a team" aria-label="Find a team" />
      </div>
      {loading && <Loading />}
      {error && <ErrorBox message={error} />}
      <div className="team-grid">
        {teams.map((t) => (
          <Link key={t.id} to={`/${league}/teams/${t.id}`} className="team-tile" style={{ '--tc': t.color || '#33415c' }}>
            <Logo src={t.logo} size={44} />
            <span>{t.name}</span>
          </Link>
        ))}
      </div>
      {data && !teams.length && <p className="muted">No teams match “{q}”.</p>}
    </>
  );
}
