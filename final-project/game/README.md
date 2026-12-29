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

## Level 03: two versions behind a flag

Mission 03 ("CORE SEVER") has two candidate versions, chosen with the
`?level3=v1|v2` URL query parameter (missing/unknown values fall back to `v1`;
the flag is read each time the level mounts, so switching needs no code edit).
The team plays both and picks one; the briefing text in
`js/content/missions.js` still describes v1 and will be finalized after the
choice.

### v1 — Thermal Lockout (default)

A dial-and-engage tuning level: set the drain current with the slider, watch
the live telemetry preview, and ENGAGE to commit. The steady-state hotspot
temperature decides the outcome — below the shutdown current HELIOS keeps
running, inside the window the protection trips a safe shutdown (win), at or
above the critical current no steady state exists and thermal runaway
destroys the transistor. COMPLETE MISSION unlocks on a safe shutdown; R
resets after a failure or replays after a win.

- `js/levels/level03/versions.js` — the `?level3=v1|v2` URL flag (pure parser).
- `js/levels/level03/index.js` — the container: dispatches to the selected
  version module (`VERSIONS = { v1, v2 }`); a version without a module shows
  a placeholder panel.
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

### v2 — Memristor Core Override (`?level3=v2`)

A 6×6 memristor crossbar puzzle: HELIOS's claim survives as one synaptic
weight W = G⁺ − G⁻ (start 80/20 µS) held in two target cells. Pick a cell,
set pulse voltage / polarity / width, and PULSE. Lower G⁺ and raise G⁻ in
alternation so |W| falls to ≤ 5 µS while the total G⁺+G⁻ stays within 14% of
its start value (a per-pulse change above 14% raises an integrity alarm;
three alarms lose the run). Three traps wake one at a time as |W| falls:
the integrity monitor (from the start), half-select at |W| ≤ 40 µS (above
2.0 V the whole row/column sees V/2 and gets rewritten too — the voltage
slider unlocks from 2.0 to 3.0 V), and sneak paths at |W| ≤ 20 µS (reads
collect neighbour current; the telemetry becomes measured values with a
ROW/COLUMN read-path toggle and qualitative sneak meters). COMPLETE MISSION
unlocks on a win; R resets the crossbar.

- `js/levels/level03/v2/config.js` — team-editable texts + game rules
  (start conductances, win/alarm limits, trap escalation points, board
  layout, slider ranges). No physics coefficients here.
- `js/levels/level03/v2/board.js` — board creation (seeded decoys + target
  pair) and pair metrics (W = G⁺ − G⁻, total).
- `js/levels/level03/v2/rules.js` — pure alarm / integrity-band / win /
  stage / status rules + formatting.
- `js/levels/level03/v2/hud.js` — control panel (pure `hudModel` + thin DOM):
  telemetry, cell selector, voltage/polarity/width controls, PULSE, read-path
  toggle, outcome banners.
- `js/levels/level03/v2/render.js` — canvas crossbar (cells colored by
  conductance, G⁺/G⁻ target markers, half-select tint, stage-3 read-path
  dashes) + pure geometry/color helpers.
- `js/levels/level03/v2/index.js` — playable core: selection, pulse commit,
  alarm/win/stage flow, direct → measured telemetry switch.
- `js/physics/level03v2.js` — **team-owned**: the Strukov et al. linear
  dopant-drift model ported verbatim from the team's v2 spec (R(x), dx/dt,
  exact constant-voltage integration, write threshold, half-select
  pulseCrossbar, Ij = Σi Vi·Gij senseCurrent, V/2-scheme readCell).
  Validated against the spec's known limits in
  `tests/physics/level03v2.test.js` (0.055 V·s full-switching flux,
  pinched sinusoidal hysteresis, ~9× low-cell timing); playability guarded
  by `tests/levels/level03/v2/reachability.test.js` (greedy safe player wins
  with 0 alarms; the degenerate one-pulse win is vetoed by the band).

Controls: click a cell or set row/column, set V / polarity / width, PULSE
applies, R resets. In stage 3 the read-path toggle switches the telemetry
between the ROW and COLUMN sneak paths.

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
