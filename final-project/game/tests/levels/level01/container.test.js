import { describe, expect, it, vi } from "vitest";
import level01, { allPanelsSolved, resolveSessionSeed } from "../../../js/levels/level01/index.js";

// Page-container tests: the container mounts the registered panels side by
// side, resolves the session seed (?seed= URL parameter, else Math.random),
// gives each panel its own PRNG seed, and drives COMPLETE MISSION from their
// aggregated solved flags. jsdom has no canvas 2D context, so getContext is
// stubbed.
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
  const el = root.querySelector(selector);
  el.value = value;
  el.dispatchEvent(new Event("input"));
}

// Observable start of the mounted panel (controls + readouts).
function snapshotStart(container) {
  const root = container.querySelector(".bragg-panel");
  return {
    material: root.querySelector(".ctl-material").value,
    d1: root.querySelector(".ro-d1").textContent,
    theta: root.querySelector(".ro-theta").textContent,
    n: root.querySelector(".ro-n").textContent,
  };
}

describe("allPanelsSolved", () => {
  it("requires at least one panel and every flag true", () => {
    expect(allPanelsSolved([])).toBe(false);
    expect(allPanelsSolved([true])).toBe(true);
    expect(allPanelsSolved([false])).toBe(false);
    expect(allPanelsSolved([true, false, true])).toBe(false);
    expect(allPanelsSolved([true, true, true])).toBe(true);
  });
});

describe("resolveSessionSeed", () => {
  it("prefers an explicit override, then the ?seed= URL parameter, then random", () => {
    expect(resolveSessionSeed(42, "?seed=7", () => 0.5)).toBe(42);
    expect(resolveSessionSeed(undefined, "?seed=7", () => 0.5)).toBe(7);
    expect(resolveSessionSeed(undefined, "", () => 0.5)).toBe(2147483648);
    expect(resolveSessionSeed(undefined, "?seed=abc", () => 0.25)).toBe(1073741824);
  });
});

describe("page container", () => {
  it("mounts the blue, green, and red panels; COMPLETE unlocks only when all three are solved", () => {
    const ctx = setup(20260727);
    level01.start(ctx);
    const panels = ctx.container.querySelectorAll(".bragg-panel");
    expect(panels.length).toBe(3);
    expect(ctx.complete.disabled).toBe(true);

    const [blueRoot, greenRoot, redRoot] = panels;
    // solve the blue panel (TiO2, 420 nm window) — COMPLETE stays disabled
    setControl(blueRoot, ".ctl-material", "TiO2");
    setControl(blueRoot, ".ctl-d1", "46.55");
    setControl(blueRoot, ".ctl-n", "3");
    setControl(blueRoot, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(true);

    // solve the green panel (ZnS, 530 nm window) — still disabled
    setControl(greenRoot, ".ctl-material", "ZnS");
    setControl(greenRoot, ".ctl-d1", "74.45");
    setControl(greenRoot, ".ctl-n", "4");
    setControl(greenRoot, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(true);

    // solve the red panel (Si3N4, 560 nm window) — COMPLETE unlocks
    setControl(redRoot, ".ctl-material", "Si3N4");
    setControl(redRoot, ".ctl-d1", "94.8");
    setControl(redRoot, ".ctl-n", "9");
    setControl(redRoot, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(false);

    // live, not latched: moving off the win disables COMPLETE again
    setControl(blueRoot, ".ctl-theta", "20");
    expect(ctx.complete.disabled).toBe(true);

    level01.stop();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("acceptance 10: all three solved at once — 6 + 8 + 18 = 32 layers; extra periods re-lock", () => {
    const ctx = setup(20260727);
    level01.start(ctx);
    const [blueRoot, greenRoot, redRoot] = ctx.container.querySelectorAll(".bragg-panel");

    // team winning configs: TiO2 N=3 (blue), ZnS N=4 (green), Si3N4 N=9 (red)
    setControl(blueRoot, ".ctl-material", "TiO2");
    setControl(blueRoot, ".ctl-d1", "46.55");
    setControl(blueRoot, ".ctl-n", "3");
    setControl(blueRoot, ".ctl-theta", "0");
    setControl(greenRoot, ".ctl-material", "ZnS");
    setControl(greenRoot, ".ctl-d1", "74.45");
    setControl(greenRoot, ".ctl-n", "4");
    setControl(greenRoot, ".ctl-theta", "0");
    setControl(redRoot, ".ctl-material", "Si3N4");
    setControl(redRoot, ".ctl-d1", "94.8");
    setControl(redRoot, ".ctl-n", "9");
    setControl(redRoot, ".ctl-theta", "0");

    // completed state: every badge shown, COMPLETE enabled
    expect(ctx.complete.disabled).toBe(false);
    for (const root of [blueRoot, greenRoot, redRoot]) {
      expect(root.querySelector(".panel-badge").hidden).toBe(false);
    }

    // layers per panel: 6 + 8 + 18 = 32
    const layers = [blueRoot, greenRoot, redRoot].map((root) => {
      const text = root.querySelector(".ro-n").textContent;
      return Number(/\/\/ (\d+) layers/.exec(text)[1]);
    });
    expect(layers).toEqual([6, 8, 18]);
    expect(layers.reduce((a, b) => a + b, 0)).toBe(32);

    // optimization rule: extra periods don't win. Cranking every panel past
    // its minimum (N=16, still inside its OWN 32-layer cap — no shared
    // budget) keeps the states valid but unsolved: badges drop, the
    // contextual hint shows, and COMPLETE re-locks.
    for (const root of [blueRoot, greenRoot, redRoot]) {
      setControl(root, ".ctl-n", "16");
      expect(root.querySelector(".ro-n").textContent).toBe("N=16 // 32 layers"); // cap respected
      expect(root.querySelector(".panel-badge").hidden).toBe(true); // over the minimum stack
      expect(root.querySelector(".panel-hint").hidden).toBe(false); // contextual hint shown
    }
    expect(ctx.complete.disabled).toBe(true);

    // back at the minimum stacks: badges return and COMPLETE unlocks again
    setControl(blueRoot, ".ctl-n", "3");
    setControl(greenRoot, ".ctl-n", "4");
    setControl(redRoot, ".ctl-n", "9");
    expect(ctx.complete.disabled).toBe(false);

    level01.stop();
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

  it("stop() is safe to call when nothing is running", () => {
    level01.stop();
    const ctx = setup(9);
    level01.start(ctx);
    level01.stop();
    level01.stop(); // no throw
    expect(ctx.container.innerHTML).toBe("");
  });
});
