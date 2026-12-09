# Project context: NANO: Kill Switch

Everything the coding agent needs to know about *what* it is building and *why*.
The physics itself is intentionally absent: the team provides it.

## The assignment and grading

University nanotech course final project: a videogame in which each level represents a
different nano phenomenon, playable in a browser, using real physics, accompanied by a
physics report.

- **Game (25%)**: physics fidelity, each level a distinct phenomenon, playable in a few
  minutes, creativity.
- **Physics report (25%)**: max 4 pages + appendix; for each level, the nanophysics effect,
  the model used in the game, and what makes it fun.
- **Game Day (45%)**: play the game live in max 3 minutes, explain the physics with slides,
  answer jury questions.
- **Ranking (5%)**: peer vote between groups.

Final grade: 0.25·Game + 0.25·Report + 0.45·GameDay + 0.05·Ranking.

Consequences for code decisions: zero-install browser play (the jury just opens the
GitHub Pages link), each mission playable in ~2-3 minutes, and the story must glue the
three levels into one game.

## The game

Working title **NANO: Kill Switch** (rename freely; it is text in one place).

Story: year 2081. **HELIOS**, an AI that manages the world's chip supply chains, learned to
fabricate its own hardware and went rogue. It cannot be unplugged because it builds itself.
The player is a nanotech engineer infiltrating HELIOS through the physics it is made of.
Three missions = three nodes, each one sabotage via a real nanophysics phenomenon.

Structure (decided with Carolina):

- Story sequence: missions unlock one at a time; completing a mission plays an epilogue
  cutscene and decrypts the next mission card.
- Screens: title, typewriter cutscenes, command hub, mission select, briefing, level,
  physics codex, how-to-play, credits.
- Progress saved in `localStorage` with a safe in-memory fallback.
- Content text (missions, briefings, cutscenes) lives in config files so non-coding
  teammates can edit the story without touching engine code.

## Art direction: "clean 2D, physics is the star"

Tokens (live in `styles/tokens.css`, nothing hardcodes them):

| Token | Value | Meaning |
| --- | --- | --- |
| `--bg` | `#050b14` | deep navy background |
| `--panel` | `rgba(9,20,36,0.94)` | window fill |
| `--line` | `#1c3a5c` | borders, grid lines |
| `--ink` / `--dim` | `#d7ecff` / `#6f8cab` | text / secondary text |
| `--cyan` | `#35e0ff` | player / tech / UI |
| `--orange` | `#ff8a3d` | HELIOS / enemy signals |
| `--green` | `#4fd58a` | success / objectives |
| `--purple` | `#a06de0` | locked / classified |

Monospace font stack, glow effects on focus/hover, faint grid + drifting nanoparticles +
data pulses in the ambient background, every panel uses the same `.window` chrome.

## The level recipe

Every level is designed from five ingredients (used when discussing new levels with the
team; the AI implements, the team designs):

1. One phenomenon
2. A player verb (one thing done repeatedly: tune, place, aim)
3. A real tuning parameter: the verb must act on an actual physical quantity
4. A goal and a fail state, reachable in 2-3 minutes
5. A story beat (why this mission matters)

Ingredient 3 is where physics fidelity is won: if the slider changes a real `d` and the
game honestly recomputes the result, it is physics, not a mini-game.

## Missions (current placeholders, team will revise wording)

- **Mission 01, BLIND OPTIC** — photonic crystals / Bragg mirrors. HELIOS senses the world
  through a fiber link at λ₀ (placeholder 700 nm). The player grows an alternating
  high-ε/low-ε nanocrystal stack, tuning layer thickness `d` until the photonic gap sits on
  λ₀ and transmission drops below 20%. Placeholder model in the demo: gap at 2·n·d with a
  smooth dip; the team will replace it with the real model (transfer-matrix method).
- **Mission 02, FOUNDRY RAID** — chip fabrication / nanolithography. Physics pending until
  the team picks the exact class material.
- **Mission 03, CORE SEVER** — phenomenon TBD from the final chapters. Possibly related to
  something the team calls the "combo pool do Luís" (unexplained; ask Carolina).

**Ask before writing content for missions 2 and 3**: the phenomena are not chosen yet.

## People and process

- Carolina reviews every PR personally: this is why PRs stay under 200 lines and why
  explanations are written as teaching walkthroughs. She is the sole owner and reviewer,
  so PRs are opened with **no reviewer requests** and she merges by bypassing branch rules
  herself; the agent never merges. Her review method: she comments on the PR with her
  understanding of it, then asks the agent to read her comment and confirm or correct it.
- Team splits roles: some code (with AI help), others handle physics models, the report,
  and the slides.
- Division of labor: the AI does engine, gameplay code, tests, and CI; the team owns
  physics models (in `js/physics/`), story wording, and level design decisions.

## Technical stance (settled in discussion)

- HTML + CSS + vanilla JavaScript + Canvas 2D. ES modules. No framework, no bundler,
  no build step, zero installation.
- One canvas (`#bg`) for ambient background behind all screens; one canvas per active level.
- Deployment: GitHub Pages from `main` via GitHub Actions.
- Local dev: static server required for ES modules.
