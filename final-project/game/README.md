# NANO: Kill Switch — game

Browser game for the nanotech final project. Plain static files: ES modules, no
framework, no build step.

## Commands

All commands run from this directory (`final-project/game`):

| Command                | What it does                                                      |
| ---------------------- | ----------------------------------------------------------------- |
| `npm install`          | install dev tooling (ESLint, Prettier, Vitest)                    |
| `npm test`             | run the Vitest suite once                                         |
| `npm run test:watch`   | run tests in watch mode                                           |
| `npm run lint`         | ESLint over all JS                                                |
| `npm run format:check` | verify Prettier formatting                                        |
| `npm run format`       | auto-format with Prettier                                         |
| `npm run serve`        | static server for local dev (ES modules need HTTP, not `file://`) |

Then open the printed URL (default http://localhost:3000).

## Layout

- `index.html` — all screen markup, loads `js/main.js`
- `styles/` — `tokens.css` (the whole look), `base.css`, `windows.css`, `screens.css`
- `js/core/` — scene manager, state, audio
- `js/content/` — story text configs (edit these, not the engine)
- `js/scenes/` — one module per screen
- `js/levels/` — level modules + `registry.js` (the plug-in point)
- `js/physics/` — **team-owned** physics models; the AI only writes `TODO-PHYSICS` stubs
- `tests/` — Vitest suite mirroring `js/`

## Deployment (GitHub Pages)

The game is plain static files and is deployed automatically to GitHub Pages from
`main` by `.github/workflows/deploy.yml` (runs on every push to `main` that touches
`final-project/game/`, or manually via "Run workflow").

After merging the deploy workflow, one manual step is required **once** by the repo
owner: Settings → Pages → Source: **GitHub Actions**. The game then goes live at
`https://<owner>.github.io/nanotech-homeworks/` — the deploy workflow uploads
`final-project/game/` as the site root, so `index.html` is served at the root URL,
not under `/final-project/game/`.

All asset and module paths in the game are relative, so this works without changes.
