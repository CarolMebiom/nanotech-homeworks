// Level 01 page container: a single page holding the Bragg-mirror panels
// side by side (they stack responsively when narrow — see styles/screens.css).
// Registry-facing { start(ctx), stop() } interface with
// ctx = { container, complete, seed? }.
//
// Panel optics and controls remain independent. The container aggregates
// their live states for two level-level rules: every panel must be solved,
// and the three mirrors together must fit the clean-room layer budget.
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
import {
  MAX_TOTAL_LAYERS,
  N_MAX,
  N_MIN,
  isWithinLayerBudget,
  physicalLayerCount,
  totalPhysicalLayers,
} from "./shared.js";

// Panel registry for this page: one panel per cone peak
// (420 nm S, 530 nm M, 560 nm L), each mirroring js/levels/level01/blue/.
const PANEL_MOUNTS = [mountBlue, mountGreen, mountRed];

// Pure: every mounted panel has met its optical win condition.
export function allPanelsSolved(flags) {
  return flags.length > 0 && flags.every(Boolean);
}

// Pure: the complete mission requires both optical wins and the shared
// physical-layer budget. Keep this separate from allPanelsSolved so callers
// can still inspect the panel flags independently.
export function isMissionComplete(flags, states = []) {
  return (
    flags.length === PANEL_MOUNTS.length &&
    states.length === PANEL_MOUNTS.length &&
    allPanelsSolved(flags) &&
    isWithinLayerBudget(states)
  );
}

// Pure: live budget information for the HUD and for tests/other callers.
export function layerBudgetStatus(states = []) {
  const total = totalPhysicalLayers(states);
  return {
    total,
    max: MAX_TOTAL_LAYERS,
    overBudget: total > MAX_TOTAL_LAYERS,
    withinBudget: isWithinLayerBudget(states),
  };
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
    const states = PANEL_MOUNTS.map(() => null);

    // Shared clean-room coordination. While panels are mounting, reserve the
    // minimum two layers for each panel that has not mounted yet; this keeps
    // every seeded start feasible instead of letting the first panel consume
    // the whole budget. During later edits there are no unmounted panels.
    const reservedLayers = (index) =>
      states.slice(index + 1).filter((state) => state === null).length * physicalLayerCount(N_MIN);
    const usedByOthers = (index) =>
      states.reduce(
        (total, state, i) => (i === index || !state ? total : total + physicalLayerCount(state.N)),
        0
      );
    const fitsBudget = (index, candidate) => {
      if (
        !candidate ||
        !Number.isInteger(candidate.N) ||
        candidate.N < N_MIN ||
        candidate.N > N_MAX
      ) {
        return false;
      }
      return (
        usedByOthers(index) + physicalLayerCount(candidate.N) + reservedLayers(index) <=
        MAX_TOTAL_LAYERS
      );
    };
    const getRandomOptions = (index) => {
      const available = MAX_TOTAL_LAYERS - usedByOthers(index) - reservedLayers(index);
      const nMax = Math.max(N_MIN, Math.min(N_MAX, Math.floor(available / 2)));
      return { nMax, isAllowed: (candidate) => fitsBudget(index, candidate) };
    };

    const budgetLine = document.createElement("div");
    budgetLine.className = "level-layer-budget";
    budgetLine.title =
      "The three mirrors share 26 physical layers; edits and re-rolls that would exceed the total are rejected.";

    const refresh = () => {
      const budget = layerBudgetStatus(states);
      budgetLine.textContent = `Clean-room budget: ${budget.total} / ${budget.max} layers${
        budget.overBudget ? " — over budget" : ""
      }`;
      budgetLine.classList.toggle("over-budget", budget.overBudget);
      ctx.complete.disabled = !isMissionComplete(flags, states);
    };

    const handles = PANEL_MOUNTS.map((mount, i) => {
      const slot = document.createElement("div");
      slot.className = "panel-slot";
      ctx.container.appendChild(slot);
      return mount(slot, {
        seed: drawPanelSeed(master),
        canAcceptState(candidate) {
          return fitsBudget(i, candidate);
        },
        randomOptions() {
          return getRandomOptions(i);
        },
        onStateChange(state, status) {
          states[i] = state;
          flags[i] = status.solved;
          refresh();
        },
      });
    });

    ctx.container.appendChild(budgetLine);
    // Discreet seed display for reproducible debugging (?seed=<n> in the URL).
    const seedLine = document.createElement("div");
    seedLine.className = "level-seed";
    seedLine.textContent = `seed ${sessionSeed}`;
    seedLine.title = `Add ?seed=${sessionSeed} to the URL to reproduce this start`;
    ctx.container.appendChild(seedLine);
    refresh();
    active = { handles, container: ctx.container };
  },
  stop() {
    if (!active) return;
    for (const handle of active.handles) handle.destroy();
    active.container.innerHTML = "";
    active = null;
  },
};
