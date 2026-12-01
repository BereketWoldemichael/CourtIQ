import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Logo } from './ui.jsx';

// Search box that finds players by name and calls onPick(player)
export default function PlayerPicker({ league, onPick, exclude, placeholder = 'Search a player' }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) return setResults([]);
    setBusy(true);
    const t = setTimeout(() => {
      api(`/${league}/players/search?q=${encodeURIComponent(q.trim())}`)
        .then((r) => setResults(r.players.filter((p) => p.id !== exclude)))
        .catch(() => setResults([]))
        .finally(() => setBusy(false));
    }, 250);
    return () => clearTimeout(t);
  }, [q, league, exclude]);

  return (
    <div className="picker">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} aria-label={placeholder} />
      {busy && <div className="picker-note muted">Searching…</div>}
      {!!results.length && (
        <ul className="picker-list">
          {results.map((p) => (
            <li key={p.id}>
              <button onClick={() => { onPick(p); setQ(''); setResults([]); }}>
                <Logo src={p.team?.logo} size={20} />
                <span>{p.name}</span>
                <span className="muted small">{p.position} · {p.team?.abbreviation}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {league === 'ncaa' && <div className="picker-note muted small">College search covers AP Top 25 rosters. Open any team to see its players.</div>}
    </div>
  );
}
