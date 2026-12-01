import { Link, useParams } from 'react-router-dom';
import { useApi } from '../api.js';
import { ErrorBox, Loading, Logo } from '../components/ui.jsx';

export default function Team({ league }) {
  const { id } = useParams();
  const { data, error, loading } = useApi(`/${league}/teams/${id}`);
  if (loading) return <Loading />;
  if (error) return <ErrorBox message={error} />;
  const { team, roster } = data;

  return (
    <>
      <section className="hero" style={{ '--tc': team.color || '#33415c' }}>
        <Logo src={team.logo} size={84} />
        <div>
          <h1>{team.name}</h1>
          <div className="hero-meta">
            {team.record && <span><b>{team.record}</b> record</span>}
            {team.standing && <span>{team.standing}</span>}
          </div>
        </div>
      </section>
      <section className="card">
        <h2>Roster</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>#</th><th>Player</th><th>Pos</th><th>Ht</th><th>Wt</th><th>{league === 'nba' ? 'Age' : 'Class'}</th>{league === 'nba' && <th>College</th>}</tr></thead>
            <tbody>
              {roster.map((p) => (
                <tr key={p.id}>
                  <td className="muted">{p.jersey}</td>
                  <td><Link to={`/${league}/players/${p.id}`} className="plink">{p.name}</Link></td>
                  <td>{p.position}</td>
                  <td className="nowrap">{p.height}</td>
                  <td className="nowrap">{p.weight}</td>
                  <td>{league === 'nba' ? p.age : p.experience}</td>
                  {league === 'nba' && <td className="muted">{p.college || '–'}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
