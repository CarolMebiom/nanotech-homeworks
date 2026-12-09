# PR-by-PR build plan

Build the game from the validated prototype (`skeleton-reference.md`) in review-sized
steps, so Carolina can follow and learn the codebase one PR at a time.

## Ground rules

- Build the PRs **in order**, **one at a time**. Create a PR, explain it, wait for review
  and merge before starting the next. Never push to `main` directly. Open every PR
  **without requesting reviewers**: Carolina reviews solo. She reviews by commenting on the
  PR with her understanding of it; when she asks you to read her comment, verify it against
  the actual changes, confirm what is right, correct what is wrong, and only start the next
  PR after she merges. Never merge yourself.
- Hard cap: **fewer than 200 changed lines of game code per PR** (additions + deletions
  across `js/`, `styles/`, `index.html`, configs, and workflows). **Tests, README, and
  documentation do not count** toward the cap, so every PR can carry its full test coverage
  and docs. Where a step below is marked "likely needs a split", split it
  (e.g. PR-09a / PR-09b) and say so.
- CI must be green before the PR is opened.
- Every PR description uses the template below, written as a teaching walkthrough.

## PR description template

```
PR-XX: <short title>

## What this adds
<one paragraph, plain language>

## Why
<the design decision behind it, and how it connects to previous steps>

## How it works
<file-by-file walkthrough: name every file, what it does, why it lives where it does>

## How to verify
<numbered click-through or command steps the reviewer can follow>

## Review focus
<the one or two things to scrutinize hardest>

## Tests
<what is covered, file by file>
```

## The steps

### PR-01: Project scaffold + tooling + CI
- **Goal**: an empty but fully working project and pipeline.
- **Files**: folder structure per `architecture.md`, `package.json`, `eslint.config.js`,
  `.prettierrc`, `vitest.config.js` (all from `ci-reference.md`), placeholder `index.html`,
  `tests/smoke.test.js`, `.github/workflows/ci.yml`, `README.md` (run/test commands).
- **Tests**: sanity test proving Vitest runs.
- **Verify**: CI green; `npm test` passes locally.
- **Explain**: what each tool does and why it exists.

### PR-02: Art style foundation (likely needs a split)
- **PR-02a**: `styles/tokens.css` + `styles/base.css` + title screen markup/styling.
- **PR-02b**: `styles/windows.css` + `styles/screens.css` + remaining static screen markup
  (cutscene, hub, missions, briefing, level, codex, howto, credits), with placeholder text.
- **Goal**: the full visual identity as pure CSS, no game logic yet.
- **Tests**: smoke test that every stylesheet referenced by `index.html` exists.
- **Verify**: `npm run serve`, title screen looks right, all windows styled.
- **Explain**: the token system: how the whole game is rethemed from one file.

### PR-03: Core engine: scene manager + state
- **Goal**: the two systems everything else uses.
- **Files**: `js/core/scenes.js`, `js/core/state.js`, minimal `js/main.js` boot.
- **Tests**: `showScene` toggles `.active` and fires `onEnter`; unlock rules
  (complete mission 0 → mission 1 unlocks); save/load with and without `localStorage`
  (mocked failure → in-memory fallback).
- **Verify**: `showScene('hub')` in the browser console switches screens.
- **Explain**: the scene-manager pattern and state as the single source of truth.

### PR-04: Ambient background
- **Goal**: the nanoparticle field behind all screens.
- **Files**: `js/bg/background.js` (pure helpers exported: particle step, wrap-around,
  pulse respawn).
- **Tests**: the pure helpers (wrap-around edges, respawn behavior).
- **Verify**: particles drift, data pulses cross the screen behind the windows.

### PR-05: Content configs + codex
- **Goal**: story text separated from engine, plus the first content-driven screen.
- **Files**: `js/content/missions.js`, `js/content/cutscenes.js`, `js/scenes/codex.js`.
- **Tests**: mission status transitions (locked/ready/complete); codex renders one entry
  per mission.
- **Verify**: codex screen opens from the hub with three entries.
- **Explain**: the content/engine separation; how teammates edit story without code.

### PR-06: Cutscene engine
- **Goal**: typewriter cutscenes.
- **Files**: `js/scenes/cutscene.js` (state machine extracted as pure function).
- **Tests**: advance machine: typing → click reveals line → click advances → end fires
  callback exactly once.
- **Verify**: trigger a cutscene from console, click through it, callback returns to hub.

### PR-07: Screens + hub flow
- **Goal**: the full menu loop, clickable.
- **Files**: `js/scenes/title.js`, `hub.js`, `missions.js`, `briefing.js`, button wiring in
  `js/main.js`.
- **Tests**: card classes for locked/ready/complete; clicking a locked card does nothing;
  briefing fills from config; CONTINUE visibility rule.
- **Verify**: title → hub → missions → briefing → back, all by mouse.

### PR-08: Level system
- **Goal**: the level screen shell and the plug-in point.
- **Files**: `js/scenes/level.js`, `js/levels/registry.js`, "sector encrypted" empty mode.
- **Tests**: registry dispatch (level 0 vs null → play vs empty mode); mode toggling.
- **Verify**: launching a mission without a level shows the encrypted placeholder.
- **Explain**: how a future level plugs in with zero engine changes.

### PR-09: Level 01, Bragg sandbox (split into two PRs)
- **PR-09a rendering**: `js/levels/level01/render.js` (stack, waves, spectrum) + physics
  stub `js/physics/bragg.js` with `TODO-PHYSICS` markers (placeholder formulas from the
  prototype, clearly labeled as team-owned).
- **PR-09b interaction**: `js/levels/level01/hud.js` + `win.js`: slider input, live
  readouts, objective check, enable COMPLETE button.
- **Tests** (mock `js/physics/bragg.js`): win check flips the objective at the threshold;
  readout formatting; slider updates propagate.
- **Verify**: play it: slide `d`, the gap moves, T(λ₀) falls, COMPLETE enables.
- **Explain**: the physics boundary in practice: which functions are placeholders the team
  will replace (transfer-matrix), and how the game calls them.

### PR-10: Completion + unlock flow
- **Goal**: finishing a mission drives the story forward.
- **Files**: `completeMission` in `js/core/state.js`, wiring, epilogue cutscenes after each
  mission, reset progress.
- **Tests**: completing mission i unlocks i+1 (mission 3 caps); persists across save/load;
  correct epilogue chosen.
- **Verify**: finish level 01 → epilogue → mission 02 card turns READY; reset works.

### PR-11: Sound + polish
- **Files**: `js/core/audio.js`, sound toggle, how-to/credits final text, hub clock.
- **Tests**: `blip` respects the toggle; toggle label updates.
- **Verify**: UI clicks make the short blip; toggle silences it.

### PR-12: Deploy to GitHub Pages
- **Files**: `.github/workflows/deploy.yml` (from `ci-reference.md`), README deployment
  section, audit that all paths are relative.
- **Verify**: after merge the game is live on the Pages URL. Tell Carolina the one manual
  step: repo Settings → Pages → Source: GitHub Actions.
- **Explain**: how CI and deploy differ; why relative paths matter under a subpath.

## After the skeleton

New levels follow the same rhythm, always two separate PRs:

1. **Engine PR** (AI): `js/levels/levelNN/` code + tests with `js/physics/<name>.js`
   stubbed with `TODO-PHYSICS`.
2. **Physics PR** (team): the real model in `js/physics/<name>.js`, reviewed by the team.

Never mix physics and engine changes in one PR.
