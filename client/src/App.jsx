import { Navigate, NavLink, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { LEAGUES } from './api.js';
import Home from './pages/Home.jsx';
import Teams from './pages/Teams.jsx';
import Team from './pages/Team.jsx';
import Player from './pages/Player.jsx';
import Compare from './pages/Compare.jsx';

function Layout() {
  const { league } = useParams();
  const navigate = useNavigate();
  if (!LEAGUES[league]) return <Navigate to="/nba" replace />;

  return (
    <>
      <header className="top">
        <div className="wrap top-inner">
          <NavLink to={`/${league}`} className="logo">Court<span>IQ</span></NavLink>
          <div className="toggle" role="group" aria-label="League">
            {Object.entries(LEAGUES).map(([k, v]) => (
              <button key={k} className={k === league ? 'on' : ''} onClick={() => navigate(`/${k}`)}>{v}</button>
            ))}
          </div>
          <nav className="nav">
            <NavLink to={`/${league}`} end>Scores</NavLink>
            <NavLink to={`/${league}/teams`}>Teams</NavLink>
            <NavLink to={`/${league}/compare`}>Compare</NavLink>
          </nav>
        </div>
      </header>
      <main className="wrap main">
        <Routes>
          <Route index element={<Home league={league} />} />
          <Route path="teams" element={<Teams league={league} />} />
          <Route path="teams/:id" element={<Team league={league} />} />
          <Route path="players/:id" element={<Player league={league} />} />
          <Route path="compare" element={<Compare league={league} />} />
          <Route path="*" element={<Navigate to={`/${league}`} replace />} />
        </Routes>
      </main>
      <footer className="wrap foot">
        Data from ESPN's public APIs. Built by <a href="https://bereketwoldemichael.github.io/">Bereket Woldemichael</a>.
      </footer>
    </>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/nba" replace />} />
      <Route path="/:league/*" element={<Layout />} />
    </Routes>
  );
}
