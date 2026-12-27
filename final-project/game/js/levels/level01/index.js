// Level 01 page container: a single page holding the independent Bragg-mirror
// panels side by side (they stack responsively when narrow — see
// styles/screens.css). Registry-facing { start(ctx), stop() } interface with
// ctx = { container, complete, seed? }.
//
// Panels are fully independent: no stage progression, no shared mutable
// state, no locking. The container only aggregates their solved flags to
// drive the COMPLETE MISSION button; it never reaches into a panel.
//
// Session seed: read from the ?seed= URL parameter when present (reproducible
// debugging), otherwise derived from Math.random() so no two sessions start
// the same. The seed is shown discreetly under the panels. Each panel gets
// its own PRNG seed drawn from a master stream, so a fixed session seed
// reproduces the whole page while panels keep independent streams.
import { mountPanel as mountBlue } from "./blue/index.js";
import { mountPanel as mountGreen } from "./green/index.js";
import { mountPanel as mountRed } from "./red/index.js";
import { deriveSessionSeed, drawPanelSeed, mulberry32, readSeedParam } from "./rng.js";

// Panel registry for this page: one independent panel per cone peak
// (420 nm S, 530 nm M, 560 nm L), each mirroring js/levels/level01/blue/.
const PANEL_MOUNTS = [mountBlue, mountGreen, mountRed];

// Pure: COMPLETE MISSION unlocks when every mounted panel is solved.
export function allPanelsSolved(flags) {
  return flags.length > 0 && flags.every(Boolean);
}

// Pure: resolve the session seed — explicit override (tests), then the
// ?seed= URL parameter, then a fresh Math.random-derived seed.
export function resolveSessionSeed(override, search, random = Math.random) {
  if (Number.isInteger(override) && override >= 0) return override >>> 0;
  return readSeedParam(search) ?? deriveSessionSeed(random);
}

let active = null;

export default {
  start(ctx) {
    ctx.container.innerHTML = "";
    ctx.complete.disabled = true;
    const sessionSeed = resolveSessionSeed(ctx.seed, window.location.search);
    const master = mulberry32(sessionSeed);
    const flags = PANEL_MOUNTS.map(() => false);
    const handles = PANEL_MOUNTS.map((mount, i) => {
      const slot = document.createElement("div");
      slot.className = "panel-slot";
      ctx.container.appendChild(slot);
      return mount(slot, {
        seed: drawPanelSeed(master),
        onSolvedChange(solved) {
          flags[i] = solved;
          ctx.complete.disabled = !allPanelsSolved(flags);
        },
      });
    });
    // Discreet seed display for reproducible debugging (?seed=<n> in the URL).
    const seedLine = document.createElement("div");
    seedLine.className = "level-seed";
    seedLine.textContent = `seed ${sessionSeed}`;
    seedLine.title = `Add ?seed=${sessionSeed} to the URL to reproduce this start`;
    ctx.container.appendChild(seedLine);
    active = { handles, container: ctx.container };
  },
  stop() {
    if (!active) return;
    for (const handle of active.handles) handle.destroy();
    active.container.innerHTML = "";
    active = null;
  },
};
