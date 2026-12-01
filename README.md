# CourtIQ

Basketball analytics for the NBA and NCAA men's college basketball. Check scores, standings and the AP Top 25, browse any team's roster, dig into a player's season, and compare two players side by side.

## Features

- **NBA and NCAA in one app**: switch leagues with one click. Covers all 30 NBA teams and all 365 Division I teams.
- **Scores by day**: live, final and upcoming games with records and Top 25 ranks. Step back and forth through dates.
- **Standings and rankings**: NBA conference standings with playoff and play-in cutoffs, streaks and last 10; the college AP Top 25 with week-over-week movement.
- **Team pages**: record, standing and full roster.
- **Player pages**: season averages, shooting splits, and this season compared with career numbers.
- **Head-to-head comparison**: search any two players and see who leads each category, with turnovers counted as lower-is-better.
- **3D player models**: every player gets an interactive 3D model (Three.js) drawn to their real height, in their team's colors and jersey number, with their ESPN photo as the face. Drag to spin, scroll to zoom. On the compare page both players stand side by side to scale.

## How it works

```
React (Vite) ──► Express API ──► ESPN public JSON endpoints
                     │
                     ├─ normalize.js: turns ESPN's nested responses into small, consistent objects
                     │   (NBA and college use different stat names; both map to the same keys)
                     └─ espn.js: in-memory cache with per-endpoint TTLs (scores 1 min, rosters 6 h)
```

The browser only talks to the CourtIQ server. The server caches responses so repeat page views are fast and ESPN isn't called on every request.

| Folder | Stack |
|---|---|
| `server/` | Node.js, Express 5, Jest, Supertest |
| `client/` | React 18, React Router, Vite, Three.js |

## Run it

Requires Node 20+.

```bash
npm run install:all
npm run dev:server     # API on http://localhost:5050
npm run dev:client     # app on http://localhost:5173 (new terminal)
```

Production build (server also serves the React app):

```bash
npm run build && npm start      # http://localhost:5050
# or
docker build -t courtiq . && docker run -p 5050:5050 courtiq
```

## Tests

```bash
npm test
```

Tests run against saved ESPN responses in `server/tests/fixtures`, covering data normalization for both leagues, every API route, caching, and comparison logic.

## API

| Path | Description |
|---|---|
| `GET /api/:league/teams` | All teams (`league` is `nba` or `ncaa`) |
| `GET /api/:league/teams/:id` | Team record, standing and roster |
| `GET /api/:league/players/search?q=` | Find players by name |
| `GET /api/:league/players/:id` | Player bio with season and career averages |
| `GET /api/:league/compare?a=&b=` | Head-to-head comparison of two players |
| `GET /api/:league/scoreboard?date=YYYYMMDD` | Games for a day |
| `GET /api/nba/standings` | Conference standings |
| `GET /api/ncaa/rankings` | AP Top 25 |

## Note on data

CourtIQ uses ESPN's publicly accessible JSON endpoints, which are unofficial and can change without notice. It's a personal, non-commercial project.

## Author

Bereket Woldemichael · [Portfolio](https://bereketwoldemichael.github.io/) · [GitHub](https://github.com/BereketWoldemichael)
