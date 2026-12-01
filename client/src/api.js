import { useEffect, useState } from 'react';

export async function api(path) {
  const res = await fetch(`/api${path}`);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error || `Request failed (${res.status})`);
  return body;
}

// Fetch helper hook: returns { data, error, loading }
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    if (!path) return setState({ data: null, error: null, loading: false });
    let live = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    api(path)
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch((error) => live && setState({ data: null, error: error.message, loading: false }));
    return () => { live = false; };
  }, [path]);
  return state;
}

export const LEAGUES = { nba: 'NBA', ncaa: 'NCAA' };

export const fmt = (v, key) => {
  if (v == null) return '–';
  if (['fgPct', 'threePct', 'ftPct'].includes(key)) return `${v.toFixed(1)}%`;
  if (key === 'gp') return String(v);
  return v.toFixed(1);
};

export function ymd(d) {
  return d.toISOString().slice(0, 10).replace(/-/g, '');
}
