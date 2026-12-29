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

## Level 02: combo-pool merge game

Mission 02 ("FOUNDRY RAID") is a three-stage fling-and-merge game (Suika-style):
aim the injector, fling nanoparticles, and merge complementary pairs before the
injections run out. Stages play in sequence with a sabotage overlay between
them; COMPLETE MISSION unlocks when all three are cleared.

- `js/levels/level02/stages.js` — the three stages as team-editable data
  (types, labels, colors, merge table, goals, shot budgets, panel texts,
  overlay texts). Rewording a stage never touches logic.
- `js/levels/level02/rules.js` — pure merge/goal/win-lose rules.
- `js/levels/level02/game.js` — pure play simulation (aim clamp, start
  spawns, pair resolution, status machine).
- `js/levels/level02/arena.js` — pure arena geometry and motion (walls, floor
  drain gap, funnel slopes, ball stepping, pair collisions).
- `js/levels/level02/render.js` — canvas renderer (palette mirrors tokens.css).
- `js/levels/level02/hud.js` — side panel (stage texts, telemetry, toolkit);
  `hudModel` is pure and unit-tested.
- `js/levels/level02/index.js` — the level module: loop, input, stage flow.
- `js/physics/level02.js` — **team-owned**: the Skyrmion Hall / Magnus drift
  model from the physics report. `driftAcceleration(vx, vy, stageId)` applies
  the report's perpendicular velocity kick (vx ← vx − k·vy, vy ← vy + k·vx,
  i.e. v_drift ∝ ẑ×v) with the report's per-phase coefficients (k = 0.005 in
  phase 2, 0.006 in phase 3, 0 in phase 1) per fixed 1/60 s step. The loop
  calls it once per ball per step and once for the orange aim-preview vector.

Controls: mouse aim, click or SPACE to inject, 1–4 or a toolkit chip click to
select ammo, R to reset the stage (on the win screen, R replays the mission).

Fixed timestep: the simulation advances in constant 1/60 s steps (accumulator
pattern, `js/levels/level02/clock.js`) inside the requestAnimationFrame render
loop — rendering may fire more or less often, but per-step constants (shot
speed, drift acceleration) mean the same on 60/120/144 Hz displays. Physics
models in `js/physics/level02.js` are calibrated per 1/60 s step.

Known prototype game-feel (flagged for review, not bugs): no gravity — balls
glide and slow only via bounce damping; locked (merged) products are
pass-through; start blocks use `Math.random` (no seeded `?seed=` RNG yet).

## Level 03: thermal lockout (two versions behind a flag)

Mission 03 ("CORE SEVER") is a dial-and-engage tuning level: set the drain
current with the slider, watch the live telemetry preview, and ENGAGE to
commit. The steady-state hotspot temperature decides the outcome — below the
shutdown current HELIOS keeps running, inside the window the protection trips
a safe shutdown (win), at or above the critical current no steady state exists
and thermal runaway destroys the transistor. COMPLETE MISSION unlocks on a
safe shutdown; R resets after a failure or replays after a win.

- `js/levels/level03/versions.js` — the `?level3=v1|v2` URL flag (pure parser;
  missing/unknown values fall back to `v1`). Read each time the level mounts.
- `js/levels/level03/index.js` — the container: dispatches to the selected
  version module (`VERSIONS = { v1, v2: null }`); a version without a module
  shows a placeholder panel. The team's second version plugs into `v2`.
- `js/levels/level03/v1/config.js` — team-editable texts (panel, outcome
  banners, canvas labels) + slider game data. No physics numbers here.
- `js/levels/level03/v1/rules.js` — pure win-window rules + formatting.
- `js/levels/level03/v1/hud.js` — control panel (pure `hudModel` + thin DOM).
- `js/levels/level03/v1/index.js` — playable core: slider preview, ENGAGE
  commit, status machine, canvas redraw on every state change.
- `js/levels/level03/v1/render.js` — canvas cross-section (GaN → TBR interface
  → diamond → base plate, hotspot glow at the gate's drain edge) + temperature
  gauge with the protection-threshold marker.
- `js/physics/level03.js` — **team-owned**: the thermal model ported from the
  level-03 report (parameter table, Rth eq. 2, steady-state solver for eq. 3
  with runaway detection past κc, eq. 4 thresholds, eq. 5 Arrhenius lifetime
  ratio). Validated against the report's comparison table in
  `tests/physics/level03.test.js`.

Controls: slider sets the current, ENGAGE commits, R resets. Telemetry is a
preview at the set current; the shutdown/critical currents stay hidden — the
player finds the window from the readouts.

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
