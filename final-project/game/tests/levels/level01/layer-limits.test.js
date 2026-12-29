import { describe, expect, it, vi } from "vitest";
import level01, { isMissionComplete, layerBudgetStatus } from "../../../js/levels/level01/index.js";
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
  MAX_TOTAL_LAYERS,
  N_MAX,
  SELECTABLE_MATERIALS,
  isWithinLayerBudget,
  totalPhysicalLayers,
} from "../../../js/levels/level01/shared.js";

const PANELS = [
  {
    name: "blue",
    logic: blueLogic,
    status: blueStatus,
    buildDom: buildBlueDom,
    win: { material: "TiO2", d1: 51.8, thetaDeg: 0, N: 3 },
    minPairs: 3,
    minLayers: 6,
    window: { min: 49, max: 54 },
  },
  {
    name: "green",
    logic: greenLogic,
    status: greenStatus,
    buildDom: buildGreenDom,
    win: { material: "ZnS", d1: 79.7, thetaDeg: 0, N: 3 },
    minPairs: 3,
    minLayers: 6,
    window: { min: 77, max: 85 },
  },
  {
    name: "red",
    logic: redLogic,
    status: redStatus,
    buildDom: buildRedDom,
    win: { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 6 },
    minPairs: 6,
    minLayers: 12,
    window: { min: 97, max: 99 },
  },
];
const asCases = PANELS.map((panel) => [panel.name, panel]);

describe("local period cap and tabulated minimum stacks", () => {
  it("uses a 13-period / 26-physical-layer local cap", () => {
    expect(N_MAX).toBe(13);
    expect(MAX_PHYSICAL_LAYERS).toBe(26);
    expect(MAX_TOTAL_LAYERS).toBe(26);
  });

  it.each(asCases)("%s: N=13 is accepted and N=14 is rejected everywhere", (_name, panel) => {
    expect(panel.logic.validateState({ ...panel.win, N: 13 })).toBe(true);
    expect(panel.logic.validateState({ ...panel.win, N: 14 })).toBe(false);
    const previous = panel.logic.createState();
    expect(panel.logic.applyParams(previous, { ...panel.win, N: 14 })).toBe(previous);
    expect(panel.logic.isSolved({ ...panel.win, N: 14 })).toBe(false);
    const status = panel.status({ ...panel.win, N: 14 });
    expect(status.valid).toBe(false);
    expect(status.solved).toBe(false);
  });

  it.each(asCases)("%s: the N slider tops out at 13 periods", (_name, panel) => {
    document.body.innerHTML = '<div id="root"></div>';
    const refs = panel.buildDom(document.getElementById("root"));
    expect(refs.n.min).toBe("1");
    expect(refs.n.max).toBe("13");
  });

  it.each(asCases)(
    "%s: the tabulated minimum is enforced by physics and the win rule",
    (_name, panel) => {
      expect(panel.logic.MIN_WIN_PAIRS).toBe(panel.minPairs);
      expect(panel.status(panel.win).layers).toBe(panel.minLayers);
      expect(panel.logic.isSolved(panel.win)).toBe(true);
      const below = { ...panel.win, N: panel.minPairs - 1 };
      const { lambdaB, reflectance } = panel.logic.computePanel(below);
      expect(panel.logic.isPeakMatched(lambdaB)).toBe(true);
      expect(reflectance).toBeLessThan(0.85);
      expect(panel.logic.isSolved(below)).toBe(false);
    }
  );

  it.each(asCases)(
    "%s: no material or control combination below the minimum solves",
    (_name, panel) => {
      for (const material of SELECTABLE_MATERIALS) {
        for (let d1 = panel.window.min; d1 <= panel.window.max + 1e-9; d1 += 0.5) {
          for (let thetaDeg = 0; thetaDeg <= 25; thetaDeg += 1) {
            for (let N = 1; N < panel.minPairs; N++) {
              expect(panel.logic.isSolved({ material, d1, thetaDeg, N })).toBe(false);
            }
          }
        }
      }
    }
  );

  it.each(asCases)(
    "%s: extra periods do not win under the existing optimization rule",
    (_name, panel) => {
      for (let N = panel.minPairs + 1; N <= N_MAX; N++) {
        const state = { ...panel.win, N };
        expect(panel.logic.isPeakMatched(panel.logic.computePanel(state).lambdaB)).toBe(true);
        expect(panel.logic.isReflectanceMet(panel.logic.computePanel(state).reflectance)).toBe(
          true
        );
        expect(panel.logic.isSolved(state)).toBe(false);
        expect(panel.logic.optimizationHint(state)).toContain("remove periods");
      }
    }
  );
});

describe("combined 26-physical-layer budget", () => {
  const minimumStates = PANELS.map((panel) => panel.win);

  it("counts 24 and 26 as within budget, but rejects 28 layers", () => {
    expect(totalPhysicalLayers(minimumStates)).toBe(24);
    expect(isWithinLayerBudget(minimumStates)).toBe(true);
    expect(isMissionComplete([true, true, true], minimumStates)).toBe(true);
    const atCap = [{ ...minimumStates[0], N: 4 }, minimumStates[1], minimumStates[2]];
    expect(totalPhysicalLayers(atCap)).toBe(26);
    expect(isWithinLayerBudget(atCap)).toBe(true);
    // Blue N=4 is over its minimum win stack, so its optical flag is false.
    expect(isMissionComplete([false, true, true], atCap)).toBe(false);
    const overCap = [{ ...minimumStates[0], N: 5 }, minimumStates[1], minimumStates[2]];
    expect(totalPhysicalLayers(overCap)).toBe(28);
    expect(isWithinLayerBudget(overCap)).toBe(false);
    expect(isMissionComplete([true, true, true], overCap)).toBe(false);
    expect(layerBudgetStatus(overCap)).toMatchObject({ total: 28, max: 26, overBudget: true });
  });

  it("requires every optical flag as well as the budget", () => {
    expect(isMissionComplete([true, false, true], minimumStates)).toBe(false);
    expect(isMissionComplete([true, true, true], [{ N: 3 }, null, { N: 6 }])).toBe(false);
  });

  it("rejects an edit that would exceed 26 layers without changing the accepted state", () => {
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
      const element = root.querySelector(selector);
      element.value = value;
      element.dispatchEvent(new Event("input"));
    }

    document.body.innerHTML =
      '<div id="level-panels"></div><button id="btn-complete" disabled></button>';
    stubCanvas();
    const ctx = {
      container: document.getElementById("level-panels"),
      complete: document.getElementById("btn-complete"),
      seed: 20260727,
    };
    level01.start(ctx);
    const [blueRoot, greenRoot, redRoot] = ctx.container.querySelectorAll(".bragg-panel");
    const roots = [blueRoot, greenRoot, redRoot];
    for (const root of roots) setControl(root, ".ctl-n", "1");
    for (const [index, panel] of PANELS.entries()) {
      setControl(roots[index], ".ctl-material", panel.win.material);
      setControl(roots[index], ".ctl-d1", String(panel.win.d1));
      setControl(roots[index], ".ctl-theta", "0");
      setControl(roots[index], ".ctl-n", String(panel.win.N));
    }
    expect(ctx.complete.disabled).toBe(false);
    expect(ctx.container.querySelector(".level-layer-budget").textContent).toBe(
      "Clean-room budget: 24 / 26 layers"
    );

    // One extra blue period fits the budget but fails the existing
    // minimum-stack optimization rule.
    setControl(blueRoot, ".ctl-n", "4");
    expect(blueRoot.querySelector(".panel-badge").hidden).toBe(true);
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".level-layer-budget").textContent).toBe(
      "Clean-room budget: 26 / 26 layers"
    );

    // A second extra period would make 28 layers, so the shared coordinator
    // rejects it and leaves the accepted 26-layer state unchanged.
    setControl(blueRoot, ".ctl-n", "5");
    expect(blueRoot.querySelector(".ro-n").textContent).toBe("N=4 // 8 layers");
    expect(blueRoot.querySelector(".panel-badge").hidden).toBe(true);
    expect(greenRoot.querySelector(".panel-badge").hidden).toBe(false);
    expect(redRoot.querySelector(".panel-badge").hidden).toBe(false);
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".level-layer-budget").textContent).toBe(
      "Clean-room budget: 26 / 26 layers"
    );
    expect(
      ctx.container.querySelector(".level-layer-budget").classList.contains("over-budget")
    ).toBe(false);

    setControl(blueRoot, ".ctl-n", "3");
    expect(ctx.complete.disabled).toBe(false);
    level01.stop();
  });
});
