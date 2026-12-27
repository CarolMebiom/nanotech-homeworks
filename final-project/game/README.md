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

## Level 01: independent Bragg panels

Mission 01 ("BLIND OPTIC") is a single page of fully independent Bragg-mirror
panels — one per HELIOS cone peak (blue 420 nm now; green 530 nm and red
560 nm join by mirroring `js/levels/level01/blue/`). No stage progression, no
shared mutable state, no locking: solving or tweaking one panel never affects
another.

- `js/levels/level01/index.js` — thin page container, registry-facing
  `{ start(ctx), stop() }` with `ctx = { container, complete, seed? }`. It
  mounts the panels and only aggregates their solved flags for the COMPLETE
  MISSION button.
- `js/levels/level01/shared.js` — constants shared by all panels (materials,
  pinned low layer Al2O3 d2 = 50 nm, d1 calibration window 44–49 nm on a
  35–60 nm track, θ 0–25°, N 1–16, R ≥ 85%, ±0.5% peak tolerance).
- `js/levels/level01/rng.js` — shared seeded randomness (mulberry32) and the
  initial-state rules every panel reuses.
- `js/levels/level01/blue/` — one panel: `logic.js` (pure logic + the `PANEL`
  config block a mirrored panel edits), `win.js` (status + formatting),
  `hud.js` (DOM), `render.js` (canvas), `index.js` (`mountPanel`).

Rules that hold in every panel:

- The low-index layer (Al2O3, n = 1.77, d2 = 50 nm) is **pinned**: it has no
  control anywhere — only a static HUD note and the drawn stack layer.
- Each panel **starts from a randomized configuration** (material uniform over
  all six, d1 uniform on the calibration window, θ uniform 0–25°, N uniform
  1–16), re-rolled until the start is **not** solved. `RE-ROLL START` draws a
  new start. Never randomized: the win condition, the calibration window, the
  pinned d2, the angle range, and the physics.
- **Seed debugging**: the session seed is shown discreetly under the panels.
  Add `?seed=<n>` to the URL to reproduce an exact start; with no parameter a
  fresh seed is derived from `Math.random()`.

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
