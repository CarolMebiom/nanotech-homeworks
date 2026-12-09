# Target architecture

The game is plain static files: ES modules loaded by `index.html`, no bundler, no framework.
Keep this structure; never collapse modules back into one file.

```
nanotech-homeworks/
├── .github/workflows/
│   ├── ci.yml                  from ci-reference.md
│   └── deploy.yml              from ci-reference.md (PR-12)
└── final-project/game/
    ├── index.html              all screen markup, links stylesheets, loads js/main.js
    ├── styles/
    │   ├── tokens.css          all art-style custom properties (the whole look)
    │   ├── base.css            reset, layout, screen container
    │   ├── windows.css         .window / .btn / .tag chrome
    │   └── screens.css        per-screen styles: cards, hud, codex, cutscene
    ├── js/
    │   ├── main.js             boot: load progress, wire buttons, show title
    │   ├── core/
    │   │   ├── scenes.js       showScene(name) + onEnter hooks
    │   │   ├── state.js        progress, save/load, mission completion + unlock rules
    │   │   └── audio.js        blip(freq, dur), sound toggle
    │   ├── content/
    │   │   ├── missions.js     MISSIONS config: codename, title, phenomenon, brief,
    │   │   │                   objective (text only, teammates may edit)
    │   │   └── cutscenes.js    CUTSCENES config: intro + epilogues (text only)
    │   ├── scenes/
    │   │   ├── title.js        title screen logic (continue visibility)
    │   │   ├── cutscene.js     typewriter engine
    │   │   ├── hub.js          hub stats
    │   │   ├── missions.js     mission cards render + lock behavior
    │   │   ├── briefing.js     briefing window fill
    │   │   ├── level.js        level screen shell (play mode vs encrypted mode)
    │   │   └── codex.js        codex entries render
    │   ├── bg/
    │   │   └── background.js   ambient nanoparticle canvas (always running)
    │   ├── levels/
    │   │   ├── registry.js     mission id -> level module (THE plug-in point)
    │   │   └── level01/        mission 1 code: render.js, hud.js, win.js
    │   └── physics/            TEAM-OWNED. Models/equations. The AI creates stubs
    │       └── bragg.js        marked TODO-PHYSICS; the team implements them.
    ├── tests/                  Vitest, mirrors js/ structure
    ├── package.json            tooling only (devDependencies), scripts in ci-reference.md
    ├── eslint.config.js        from ci-reference.md
    ├── .prettierrc             from ci-reference.md
    ├── vitest.config.js        from ci-reference.md
    └── README.md               how to run, test, deploy, add a level
```

## Module rules

- **Engine / content / physics separation**: `core`, `scenes`, `levels` never hardcode
  story text (it lives in `content/`) and never contain physics formulas (they live in
  `physics/`).
- **One responsibility per module.** If a file needs a comment to explain it does two
  things, split it.
- **Pure helpers for anything testable.** Extract logic (unlock rules, cutscene state
  machine, coordinate mapping, win checks) into pure exported functions; DOM/canvas code
  stays thin around them.
- **No physics in engine code.** If a level needs a number that comes from physics, it
  imports it from `js/physics/`. The AI writes the import and a stub; the team fills it.

## Physics plug-in interface

```js
// js/physics/bragg.js — TEAM-OWNED file. AI: stubs only, marked like this:
// TODO-PHYSICS (team): replace with the real quarter-wave / transfer-matrix model.
export function gapWavelength(d_nm, n_eff) {
  return 2 * n_eff * d_nm; // placeholder from the demo; team to validate/replace
}
export function transmission(lambda_nm, params) {
  // TODO-PHYSICS (team): real transfer-matrix spectrum.
  return 0.95; // placeholder
}
```

## Level registry (the plug-in point)

```js
// js/levels/registry.js
import level01 from "./level01/index.js";
export const LEVELS = {
  0: level01,
  1: null, // plug mission 2 here
  2: null, // plug mission 3 here
};
// Each level module exports { start(ctx), stop() } where ctx = { canvas, hud, onWin }.
```

Adding a level later = create `js/levels/levelNN/` + the team's `js/physics/<name>.js` +
register it. Nothing else changes.

## Testing conventions

- Vitest + jsdom; tests mirror `js/` paths (`js/core/state.js` → `tests/core/state.test.js`).
- What gets tested: unlock/persistence rules, scene class toggling, mission card states,
  cutscene advance state machine, codex/mission rendering counts, level win logic,
  HUD formatting, background pure helpers.
- What does not get tested: pixel-perfect canvas output. Canvas code stays thin, its pure
  helpers (wave drawing math, coordinate mapping) are tested directly.
- Physics modules are always **mocked** in tests: tests assert game logic around physics,
  never physics itself (that is the team's domain).
- Dev loop: `npm test`, `npm run lint`, `npm run format:check`, `npm run serve`.
