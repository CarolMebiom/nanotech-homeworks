import { describe, expect, it, vi } from "vitest";
import level01, { allPanelsSolved, resolveSessionSeed } from "../../../js/levels/level01/index.js";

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

function setup(seed) {
  document.body.innerHTML = `
    <div id="level-panels"></div>
    <button id="btn-complete" disabled></button>
  `;
  stubCanvas();
  return {
    container: document.getElementById("level-panels"),
    complete: document.getElementById("btn-complete"),
    seed,
  };
}

function setControl(root, selector, value) {
  const element = root.querySelector(selector);
  element.value = value;
  element.dispatchEvent(new Event("input"));
}

function snapshotStart(container) {
  const root = container.querySelector(".bragg-panel");
  return {
    material: root.querySelector(".ctl-material").value,
    d1: root.querySelector(".ro-d1").textContent,
    theta: root.querySelector(".ro-theta").textContent,
    n: root.querySelector(".ro-n").textContent,
  };
}

const WINNING = [
  { material: "TiO2", d1: 51.8, thetaDeg: 0, N: 3 },
  { material: "ZnS", d1: 79.7, thetaDeg: 0, N: 3 },
  { material: "Si3N4", d1: 98.5, thetaDeg: 0, N: 6 },
];

function solveAll(roots) {
  // Free the randomized stacks first so the hard shared cap permits the
  // minimum winning configuration to be built in mount order.
  for (const root of roots) setControl(root, ".ctl-n", "1");
  for (const [index, state] of WINNING.entries()) {
    setControl(roots[index], ".ctl-material", state.material);
    setControl(roots[index], ".ctl-d1", String(state.d1));
    setControl(roots[index], ".ctl-theta", String(state.thetaDeg));
    setControl(roots[index], ".ctl-n", String(state.N));
  }
}

describe("container pure helpers", () => {
  it("requires at least one panel and every optical flag", () => {
    expect(allPanelsSolved([])).toBe(false);
    expect(allPanelsSolved([true])).toBe(true);
    expect(allPanelsSolved([false])).toBe(false);
    expect(allPanelsSolved([true, false, true])).toBe(false);
    expect(allPanelsSolved([true, true, true])).toBe(true);
  });

  it("prefers an explicit seed, then the URL, then random", () => {
    expect(resolveSessionSeed(42, "?seed=7", () => 0.5)).toBe(42);
    expect(resolveSessionSeed(undefined, "?seed=7", () => 0.5)).toBe(7);
    expect(resolveSessionSeed(undefined, "", () => 0.5)).toBe(2147483648);
    expect(resolveSessionSeed(undefined, "?seed=abc", () => 0.25)).toBe(1073741824);
  });
});

describe("page container", () => {
  it("mounts all panels and unlocks COMPLETE only for three optical wins within budget", () => {
    const ctx = setup(20260727);
    level01.start(ctx);
    const roots = ctx.container.querySelectorAll(".bragg-panel");
    expect(roots).toHaveLength(3);
    expect(ctx.complete.disabled).toBe(true);
    solveAll(roots);
    expect(ctx.complete.disabled).toBe(false);

    // The optical win is live, not latched.
    setControl(roots[0], ".ctl-theta", "20");
    expect(ctx.complete.disabled).toBe(true);
    level01.stop();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("uses 6 + 6 + 12 = 24 layers at minimum and enforces the shared cap live", () => {
    const ctx = setup(20260727);
    level01.start(ctx);
    const roots = ctx.container.querySelectorAll(".bragg-panel");
    solveAll(roots);
    const layers = [...roots].map((root) =>
      Number(/\/\/ (\d+) layers/.exec(root.querySelector(".ro-n").textContent)[1])
    );
    expect(layers).toEqual([6, 6, 12]);
    expect(layers.reduce((a, b) => a + b, 0)).toBe(24);
    expect(ctx.complete.disabled).toBe(false);
    for (const root of roots) expect(root.querySelector(".panel-badge").hidden).toBe(false);

    // The extra period fits the budget but is over the panel's minimum win
    // stack, so the existing optimization rule keeps COMPLETE locked.
    setControl(roots[0], ".ctl-n", "4");
    expect(roots[0].querySelector(".panel-badge").hidden).toBe(true);
    expect(ctx.container.querySelector(".level-layer-budget").textContent).toBe(
      "Clean-room budget: 26 / 26 layers"
    );
    expect(ctx.complete.disabled).toBe(true);
    // A further period would make 28 layers, so the edit is rejected and
    // both the controls and the accepted 26-layer state remain unchanged.
    setControl(roots[0], ".ctl-n", "5");
    expect(roots[0].querySelector(".ro-n").textContent).toBe("N=4 // 8 layers");
    expect(ctx.container.querySelector(".level-layer-budget").textContent).toBe(
      "Clean-room budget: 26 / 26 layers"
    );
    expect(ctx.complete.disabled).toBe(true);
    setControl(roots[0], ".ctl-n", "3");
    expect(ctx.complete.disabled).toBe(false);
    level01.stop();
  });

  it("keeps seeded starts and re-rolls within the shared 26-layer cap", () => {
    const totalLayers = (roots) =>
      [...roots].reduce(
        (total, root) =>
          total + Number(/\/\/ (\d+) layers/.exec(root.querySelector(".ro-n").textContent)[1]),
        0
      );
    for (const seed of [1, 2, 3, 20260727]) {
      const ctx = setup(seed);
      level01.start(ctx);
      const roots = ctx.container.querySelectorAll(".bragg-panel");
      expect(totalLayers(roots)).toBeLessThanOrEqual(26);
      for (const root of roots) root.querySelector(".panel-reroll").click();
      expect(totalLayers(roots)).toBeLessThanOrEqual(26);
      level01.stop();
    }
  });

  it("shows the session seed discreetly under the panels", () => {
    const ctx = setup(31337);
    level01.start(ctx);
    const seedLine = ctx.container.querySelector(".level-seed");
    expect(seedLine.textContent).toBe("seed 31337");
    expect(seedLine.title).toContain("?seed=31337");
    level01.stop();
  });

  it("reproduces the same start for a fixed seed across restarts", () => {
    const ctx = setup(5150);
    level01.start(ctx);
    const first = snapshotStart(ctx.container);
    level01.stop();
    level01.start(ctx);
    expect(snapshotStart(ctx.container)).toEqual(first);
    level01.stop();
  });

  it("a different seed yields a different start", () => {
    const ctx = setup(1);
    level01.start(ctx);
    const first = snapshotStart(ctx.container);
    level01.stop();
    ctx.seed = 2;
    level01.start(ctx);
    expect(snapshotStart(ctx.container)).not.toEqual(first);
    level01.stop();
  });

  it("stop() is safe when nothing is running", () => {
    level01.stop();
    const ctx = setup(9);
    level01.start(ctx);
    level01.stop();
    level01.stop();
    expect(ctx.container.innerHTML).toBe("");
  });
});
