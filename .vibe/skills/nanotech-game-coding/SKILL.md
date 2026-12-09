---
name: "nanotech-game-coding"
description: "Load when building, reviewing, or extending the nanotech final-project browser game (working title NANO Kill Switch) in any coding session such as Vibe Code. Covers the repo location (carolmebiom/nanotech-homeworks/final-project/game), the small-PR review workflow with mandatory tests, CI/CD deploying to GitHub Pages, the modular JS architecture, the art direction, the story and level design, the ordered PR build plan, and the hard rule that the AI only writes code while the physics belongs to the human team."
---

# Nanotech Final Project Game: NANO: Kill Switch

Browser game for Carolina's nanotech course final project: three levels, each one a real
nanophysics phenomenon, wrapped in a story about shutting down a rogue AI (HELIOS).
Graded on physics fidelity, creativity, playability, a 4-page report, and a 3-minute live demo.

- Repository: `github.com/carolmebiom/nanotech-homeworks`
- The game lives in: `final-project/game`
- Deployed via GitHub Pages from `main`

Before writing any feature, read `project-context.md` (concept, story, art, missions) and
`architecture.md` (folder structure, module rules, physics plug-in interface).

## Hard rules (never violate)

1. **The AI codes, the humans own the physics.** Never derive, invent, justify, tune, or
   implement physics equations or models. All physics lives in `js/physics/` and is owned by
   the team. If gameplay needs a formula, create a stub file/function with a
   `// TODO-PHYSICS` comment and ask the team to provide the model. In tests, mock physics
   modules. If asked to "fix" or "improve" physics code, decline and refer to this rule.
2. **One small PR at a time.** Each PR changes fewer than 200 lines of game code
   (additions + deletions across `js/`, `styles/`, `index.html`, configs, and workflows)
   and contains exactly one feature or theme. Test files, the README, and other
   documentation are **exempt** from the 200-line cap: a feature ships with its full test
   coverage and docs without inflating the review. Never stack features. Create the PR
   **without requesting any reviewer**, explain it, then stop and wait for Carolina to
   review and merge before starting the next PR. Never push to `main` directly; always
   branch + PR, and never merge: Carolina merges.
3. **Explain every change clearly.** Every PR description follows the template in
   `pr-plan.md` (What / Why / How it works / How to verify / Review focus / Tests). Write the
   walkthrough as if teaching: the reviewer (Carolina) is learning the codebase through these
   PRs, so name every file, say what each piece does, and why it lives where it does.
4. **Tests with every feature.** Every PR that adds JavaScript logic adds or extends Vitest
   tests in `tests/` (structure mirrors `js/`). CI must be green before the PR is opened.
   Pure CSS/HTML PRs at minimum add a smoke test (e.g. stylesheets referenced by
   `index.html` exist).
5. **Modular organization.** Never dump everything into one file. Follow the folder
   structure in `architecture.md`; every module has one clear responsibility. Engine code,
   content text, and physics are three separate layers.
6. **Keep the pipeline green.** CI runs ESLint, Prettier check, and Vitest on every PR and
   deploys `main` to GitHub Pages. Workflows are in `ci-reference.md`; use them verbatim.

## How to work

- Follow `pr-plan.md` in order: it decomposes the validated single-file prototype
  (`skeleton-reference.md`) into review-sized PRs. Do not improvise a different order
  without asking.
- After the plan is exhausted, every new feature follows the same rhythm: propose the split,
  agree, then one PR at a time.
- **Solo review protocol.** Carolina is the sole owner and reviewer: PRs are opened with
  **no reviewer requests**. She reviews by commenting on the PR with her own understanding
  of it, then asks you to read her comment. When she does, read the PR conversation, verify
  her understanding against the actual changes, and reply honestly: confirm what she got
  right and gently correct what she did not, pointing to the exact file or line. Do not
  merge; Carolina merges after the exchange. Do not start the next PR until she merges.
- Story and mission text live in `js/content/` config files: changing words never requires
  touching engine code.
- The whole look is CSS custom properties in `styles/tokens.css`; retheming never touches JS.
- ES modules, no framework, no build step, no bundler: the game runs as plain static files.
- Local dev needs a static server (`npm run serve` in `final-project/game`) because ES modules
  do not load from `file://`.
- Asset and module paths must be relative (GitHub Pages serves from a subpath).
- Tooling (ESLint, Prettier, Vitest) is devDependencies only; the browser never needs them.

## Support files in this skill

- `project-context.md` — game concept, story, grading rubric, design decisions, art direction,
  level recipe, current mission outlines, team process.
- `architecture.md` — target folder structure, module responsibilities, physics plug-in
  interface, testing conventions.
- `pr-plan.md` — the ordered PR breakdown (PR-01 to PR-12) and the PR description template.
- `ci-reference.md` — tooling configs and GitHub Actions workflows to use verbatim.
- `skeleton-reference.md` — the validated single-file prototype (HTML in a fenced block).
  It is the source material to split across the PRs. Never commit it as-is to the repository.
