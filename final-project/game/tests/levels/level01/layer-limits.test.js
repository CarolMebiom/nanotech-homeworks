import { describe, expect, it, vi } from "vitest";
import level01 from "../../../js/levels/level01/index.js";
import * as blueLogic from "../../../js/levels/level01/blue/logic.js";
import * as greenLogic from "../../../js/levels/level01/green/logic.js";
import * as redLogic from "../../../js/levels/level01/red/logic.js";
import { buildPanelDom as buildBlueDom } from "../../../js/levels/level01/blue/hud.js";
import { buildPanelDom as buildGreenDom } from "../../../js/levels/level01/green/hud.js";
import { buildPanelDom as buildRedDom } from "../../../js/levels/level01/red/hud.js";
import { panelStatus as blueStatus } from "../../../js/levels/level01/blue/win.js";
import { panelStatus as greenStatus } from "../../../js/levels/level01/green/win.js";
import { panelStatus as redStatus } from "../../../js/levels/level01/red/win.js";
import {
  MAX_PHYSICAL_LAYERS,
  N_MAX,
  SELECTABLE_MATERIALS,
} from "../../../js/levels/level01/shared.js";

// Verification of the layer rules, asked by the team:
// 1. CAP: each panel allows at most 16 pairs (2N <= 32 physical layers) —
//    enforced at the slider, in state validation, against direct injection,
//    and in the randomizer.
// 2. MINIMUM: a panel can only be solved with at least its minimum pairs
//    (blue 3, green 4, red 9) — enforced by reflectance, which depends only
//    on material and N, so no d1/θ re-tuning can bypass it.
// 3. LEVEL: COMPLETE MISSION needs all three panels solved, so the fewest
//    pairs a player can advance with is 3 + 4 + 9 = 16 pairs (32 layers).
// 4. OPTIMIZATION RULE (team design): a panel is won ONLY at its minimum
//    pairs — on-target states with N above the minimum fail and show the
//    contextual "remove periods" hint, so extra layers cost the win.

const PANELS = [
  {
    name: "blue",
    logic: blueLogic,
    status: blueStatus,
    buildDom: buildBlueDom,
    win: { material: "TiO2", d1: 46.55, thetaDeg: 0, N: 3 },
    minPairs: 3,
    window: { min: 44, max: 49 },
  },
  {
    name: "green",
    logic: greenLogic,
    status: greenStatus,
    buildDom: buildGreenDom,
    win: { material: "ZnS", d1: 74.47, thetaDeg: 0, N: 4 },
    minPairs: 4,
    window: { min: 73, max: 80 },
  },
  {
    name: "red",
    logic: redLogic,
    status: redStatus,
    buildDom: buildRedDom,
    win: { material: "Si3N4", d1: 94.8, thetaDeg: 0, N: 9 },
    minPairs: 9,
    window: { min: 88, max: 98 },
  },
];

const asCases = PANELS.map((p) => [p.name, p]);

describe("layer cap: 16 pairs (32 layers) per panel, enforced everywhere", () => {
  it("constants: N_MAX = 16 pairs and 2N <= 32 physical layers", () => {
    expect(N_MAX).toBe(16);
    expect(MAX_PHYSICAL_LAYERS).toBe(32);
    expect(2 * N_MAX).toBeLessThanOrEqual(MAX_PHYSICAL_LAYERS);
  });

  it.each(asCases)(
    "%s: N=16 accepted; N=17 rejected by validation, injection, and win check",
    (_name, p) => {
      expect(p.logic.validateState({ ...p.win, N: 16 })).toBe(true);
      expect(p.logic.validateState({ ...p.win, N: 17 })).toBe(false);
      // direct state injection is rejected: the previous state is returned unchanged
      const prev = p.logic.createState();
      expect(p.logic.applyParams(prev, { ...p.win, N: 17 })).toBe(prev);
      // win check and status stay graceful (valid: false, no NaN leak into solved)
      expect(p.logic.isSolved({ ...p.win, N: 17 })).toBe(false);
      const s = p.status({ ...p.win, N: 17 });
      expect(s.valid).toBe(false);
      expect(s.solved).toBe(false);
    }
  );

  it.each(asCases)("%s: the N slider tops out at 16 pairs", (_name, p) => {
    document.body.innerHTML = '<div id="root"></div>';
    const refs = p.buildDom(document.getElementById("root"));
    expect(refs.n.min).toBe("1");
    expect(refs.n.max).toBe("16");
  });
});

describe("minimum pairs to solve each panel (lower bound)", () => {
  it.each(asCases)(
    "%s: below the minimum pairs, reflectance alone blocks the win (R is d1/θ-independent)",
    (_name, p) => {
      for (let N = 1; N < p.minPairs; N++) {
        const { lambdaB, reflectance } = p.logic.computePanel({ ...p.win, N });
        // λB does not depend on N, so it still matches the band — only R blocks:
        expect(p.logic.isPeakMatched(lambdaB)).toBe(true);
        expect(reflectance).toBeLessThan(0.85);
        expect(p.logic.isReflectanceMet(reflectance)).toBe(false);
        expect(p.logic.isSolved({ ...p.win, N })).toBe(false);
      }
      // sanity: at the minimum pairs the winning config solves
      expect(p.logic.isSolved(p.win)).toBe(true);
    }
  );

  it.each(asCases)(
    "%s: full sweep — no material/d1/θ combination with fewer than the minimum pairs ever solves",
    (_name, p) => {
      let checked = 0;
      for (const material of SELECTABLE_MATERIALS) {
        for (let d1 = p.window.min; d1 <= p.window.max + 1e-9; d1 += 0.25) {
          for (let thetaDeg = 0; thetaDeg <= 25; thetaDeg++) {
            for (let N = 1; N < p.minPairs; N++) {
              const state = { material, d1: Math.round(d1 * 100) / 100, thetaDeg, N };
              expect(p.logic.isSolved(state)).toBe(false);
              checked++;
            }
          }
        }
      }
      expect(checked).toBeGreaterThan(0);
    }
  );
});

describe("optimization rule: pairs above the minimum never solve", () => {
  it.each(asCases)(
    "%s: on-target states with N above the minimum fail and show the contextual hint",
    (_name, p) => {
      for (let N = p.minPairs + 1; N <= 16; N++) {
        const s = { ...p.win, N };
        const { lambdaB, reflectance } = p.logic.computePanel(s);
        expect(p.logic.isPeakMatched(lambdaB)).toBe(true); // λB still on target
        expect(p.logic.isReflectanceMet(reflectance)).toBe(true); // R still met
        expect(p.logic.isSolved(s)).toBe(false); // extra periods don't win
        expect(p.logic.optimizationHint(s)).toContain("remove periods");
      }
      // at the minimum it wins, with no hint
      expect(p.logic.isSolved(p.win)).toBe(true);
      expect(p.logic.optimizationHint(p.win)).toBeNull();
    }
  );
});

describe("level minimum: COMPLETE MISSION needs all three panels (16 pairs total)", () => {
  function stubCanvas() {
    const fake = {
      clearRect: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      arc: vi.fn(),
      stroke: vi.fn(),
      fillText: vi.fn(),
      setLineDash: vi.fn(),
      fillStyle: "",
      strokeStyle: "",
      lineWidth: 0,
      font: "",
      textAlign: "",
      globalAlpha: 1,
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(fake);
  }

  function setControl(root, selector, value) {
    const el = root.querySelector(selector);
    el.value = value;
    el.dispatchEvent(new Event("input"));
  }

  it("blue N=3 + green N=4 + red N=8 (re-tuned to match λB) cannot complete; red N=9 can", () => {
    document.body.innerHTML = `
      <div id="level-panels"></div>
      <button id="btn-complete" disabled></button>
    `;
    stubCanvas();
    const ctx = {
      container: document.getElementById("level-panels"),
      complete: document.getElementById("btn-complete"),
      seed: 20260727,
    };
    level01.start(ctx);
    const [blueRoot, greenRoot, redRoot] = ctx.container.querySelectorAll(".bragg-panel");

    // blue at its minimum: TiO2, d1=46.55, N=3, θ=0 (6 layers)
    setControl(blueRoot, ".ctl-material", "TiO2");
    setControl(blueRoot, ".ctl-d1", "46.55");
    setControl(blueRoot, ".ctl-n", "3");
    setControl(blueRoot, ".ctl-theta", "0");
    // green at its minimum: ZnS, d1=74.45, N=4, θ=0 (8 layers)
    setControl(greenRoot, ".ctl-material", "ZnS");
    setControl(greenRoot, ".ctl-d1", "74.45");
    setControl(greenRoot, ".ctl-n", "4");
    setControl(greenRoot, ".ctl-theta", "0");
    // red ONE PAIR SHORT, re-tuned so λB still matches the band: d1=97, θ=20°, N=8
    setControl(redRoot, ".ctl-material", "Si3N4");
    setControl(redRoot, ".ctl-d1", "97");
    setControl(redRoot, ".ctl-theta", "20");
    setControl(redRoot, ".ctl-n", "8");
    expect(redRoot.querySelector(".ro-lambda").textContent).toBe("λB(θ) = 559.9 nm"); // in band
    expect(redRoot.querySelector(".ro-r").textContent).toBe("R = 82%"); // below 85%
    expect(ctx.complete.disabled).toBe(true); // cannot advance one pair short

    // add the missing pair at the same re-tuned d1/θ: N=9 → solved
    setControl(redRoot, ".ctl-n", "9");
    expect(ctx.complete.disabled).toBe(false);

    // fewest pairs a player can advance with: 3 + 4 + 9 = 16 pairs (32 layers)
    const pairs = [blueRoot, greenRoot, redRoot].map((root) =>
      Number(/N=(\d+)/.exec(root.querySelector(".ro-n").textContent)[1])
    );
    expect(pairs).toEqual([3, 4, 9]);
    expect(pairs.reduce((a, b) => a + b, 0)).toBe(16);

    // optimization rule at level scale: one pair OVER the minimum, fully on
    // target (λB 559.9 nm in band, R = 89%), re-locks COMPLETE...
    setControl(redRoot, ".ctl-n", "10");
    expect(redRoot.querySelector(".ro-r").textContent).toBe("R = 89%");
    expect(ctx.complete.disabled).toBe(true);
    // ...and returning to the minimum stack unlocks it again
    setControl(redRoot, ".ctl-n", "9");
    expect(ctx.complete.disabled).toBe(false);

    level01.stop();
  });
});
