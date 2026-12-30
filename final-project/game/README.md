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

## Level 01: Bragg panels with a shared layer budget

Mission 01 ("BLIND OPTIC") is a single page with one Bragg-mirror panel per
HELIOS cone peak: blue 420 nm, green 530 nm, and red 560 nm. Panel state
objects remain independent; the container aggregates their live states for the
COMPLETE MISSION button and coordinates the shared clean-room budget.

- `js/levels/level01/index.js` — registry-facing `{ start(ctx), stop() }`
  container. It mounts the panels, shows `used / 26` physical layers, rejects
  edits and re-rolls that would exceed the shared total, and unlocks COMPLETE
  MISSION only when every panel is solved within that budget.
- `js/levels/level01/shared.js` — shared materials, pinned low layer Al2O3
  (`n = 1.62`, `d2 = 50 nm`), glass substrate `nS = 1.41`, θ 0–25°, N 1–13
  periods, R ≥ 85%, ±0.5% peak tolerance, and the 26-physical-layer total
  budget helpers.
- `js/levels/level01/rng.js` — shared seeded randomness (mulberry32) and the
  initial-state rules every panel reuses.
- `js/levels/level01/blue/` — one panel: `logic.js` (pure logic + the `PANEL`
  config block a mirrored panel edits), `win.js` (status + formatting),
  `hud.js` (DOM), `render.js` (canvas), `index.js` (`mountPanel`). Green and
  red mirror this structure with their own calibration data.

The team-owned model in `js/physics/bragg.js` uses
`λB = 2(nL·dL + nH·dH)` at normal incidence and
`λB(θ) = 2(dL + dH)·sqrt(nAvg² − sin²θ)`, where `nAvg` is weighted by the
layer thicknesses. Transmission is
`T = (4·nS/nH²)·(nL/nH)^(2N)`, with `R = 1 − T`. In the UI, N counts high/low
periods, so `2N` is the physical layer count.

| Panel        | d1 window | Minimum stack     | On-target θ interval at exact matching d1 |
| ------------ | --------- | ----------------- | ----------------------------------------- |
| Blue 420 nm  | 49–54 nm  | 6 layers (N = 3)  | 0–11.9°                                   |
| Green 530 nm | 77–85 nm  | 6 layers (N = 3)  | 0–11.8°                                   |
| Red 560 nm   | 97–99 nm  | 12 layers (N = 6) | 0–10.9°                                   |

The selectable high-layer indices are TiO2 2.49, SiO2 1.47, Si3N4 2.02, ZnS
2.31, Al2O3 1.62, and MgF2 1.42. The low-index Al2O3 layer is **pinned**: it
has no control anywhere — only a static HUD note and the drawn stack layer.
Each panel starts from a randomized configuration (material uniform over all
six, d1 uniform on its calibration window, θ uniform 0–25°, N uniform over the
available period range), re-rolled until the start is **not** solved and fits
the remaining shared budget. `RE-ROLL START` draws a new start under the same
constraint. The minimum complete design uses 24 physical layers. The existing
optimization rule still requires each panel to win at its tabulated minimum;
extra periods do not win. Independently, edits or re-rolls that would exceed
the shared 26-layer total are rejected without changing the accepted state.
Seed debugging is available with `?seed=<n>`; without it a fresh seed is
derived from `Math.random()`.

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

## Level 03: two final paths, either completes the game

Mission 03 is one progression node with two playable final paths. Completing
mission 02 unlocks both **03A** and **03B** cards in Mission Select; there is no
URL version flag. Either win completes the shared three-node game and opens its
own epilogue and ending. The other path remains unlocked for replay.

Progress stores the shared node completion separately from per-variant 03A/03B
completion and the latest ending. Legacy saves preserve their shared final-node
completion without guessing which variant produced it.

- `js/content/missions.js` — variant-specific cards, briefings, ending ids and
  epilogue keys; helpers flatten the final node into two playable cards.
- `js/levels/level03/variants.js` — canonical `03A` / `03B` ids and pure parser.
- `js/levels/level03/index.js` — dispatches using `ctx.variant`, supplied by the
  selected briefing. The implementation folders retain their internal `v1` /
  `v2` names; players only see 03A / 03B.
- `js/content/cutscenes.js` and `js/content/ending.js` — distinct resolutions.
- `js/core/state.js` — shared unlocks, independent variant completion, latest
  ending persistence, and legacy-save normalization.

### 03A — GaN Thermal Lockout

A dial-and-engage tuning level: set the drain current with the slider, watch
the live telemetry preview, and ENGAGE to commit. The steady-state hotspot
temperature decides the outcome — below the shutdown current HELIOS keeps
running, inside the window the protection trips a protected sleep (win), at or
above the critical current no steady state exists and thermal runaway
destroys the transistor. COMPLETE MISSION unlocks on a safe shutdown; R resets
after a failure or replays after a win.

The 03A ending leaves HELIOS **alive but asleep**. A bad actor can wake it
again, so this is conditional safety rather than permanent eradication.

- `js/levels/level03/v1/config.js` — team-editable texts + slider game data.
- `js/levels/level03/v1/rules.js` — pure win-window rules + formatting.
- `js/levels/level03/v1/hud.js` — control panel (pure `hudModel` + thin DOM).
- `js/levels/level03/v1/index.js` — slider preview, ENGAGE commit, status flow.
- `js/levels/level03/v1/render.js` — GaN → TBR → diamond → base-plate
  cross-section, hotspot glow and temperature gauge.
- `js/physics/level03.js` — **team-owned** thermal model (Rth, steady-state
  solver with runaway detection, thresholds and Arrhenius lifetime ratio).

Controls: slider sets the current, ENGAGE commits, R resets. Telemetry is a
preview at the set current; the shutdown/critical currents stay hidden.

### 03B — Memristor Core Override

A 6×6 memristor crossbar puzzle: HELIOS's claim survives as one synaptic
weight W = G⁺ − G⁻ (start 80/20 µS) held in two target cells. Pick a cell,
set pulse voltage / polarity / width, and PULSE. Lower G⁺ and raise G⁻ in
alternation so |W| falls to ≤ 5 µS while the total G⁺+G⁻ stays within 14% of
its start value (a per-pulse change above 14% raises an integrity alarm;
three alarms lose the run). Three traps wake one at a time as |W| falls:
the integrity monitor, half-select at |W| ≤ 40 µS, and sneak paths at
|W| ≤ 20 µS. COMPLETE MISSION unlocks on a win; R resets the crossbar.

The 03B ending **permanently erases HELIOS** and the inventions it contributed
to network and infrastructure optimization, including adaptive electric-grid
control. Those systems must be rebuilt without it.

- `js/levels/level03/v2/config.js` — team-editable texts + game rules
  (conductances, win/alarm limits, trap escalation, layout and slider ranges).
- `js/levels/level03/v2/board.js` — seeded board and pair metrics.
- `js/levels/level03/v2/rules.js` — pure alarm / integrity / win / stage rules.
- `js/levels/level03/v2/hud.js` — compact control panel: a short objective,
  closed FIELD NOTES details, two-column telemetry and grouped pulse controls.
- `js/levels/level03/v2/render.js` — conductance crossbar with high-contrast
  dark G+/G- badges, target borders, half-select tint and stage-3 read paths.
- `js/levels/level03/v2/index.js` — selection, pulse commit, alarm/win/stage
  flow and direct → measured telemetry switch.
- `js/physics/level03v2.js` — **team-owned** Strukov linear dopant-drift model,
  constant-voltage integration, half-select `pulseCrossbar`, sneak-path
  `senseCurrent` and `readCell`.

Controls: click a cell or set row/column, set V / polarity / width, PULSE
applies, R resets. In stage 3 the read-path toggle switches telemetry between
ROW and COLUMN sneak paths. Physics validation and greedy-player
reachability remain covered by `tests/physics/level03v2.test.js` and
`tests/levels/level03/v2/reachability.test.js`.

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
