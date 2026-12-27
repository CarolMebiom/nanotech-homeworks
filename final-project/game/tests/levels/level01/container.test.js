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
  it("mounts the blue and green panels; COMPLETE unlocks only when both are solved", () => {
    const ctx = setup(20260727);
    level01.start(ctx);
    const panels = ctx.container.querySelectorAll(".bragg-panel");
    expect(panels.length).toBe(2);
    expect(ctx.complete.disabled).toBe(true);

    const [blueRoot, greenRoot] = panels;
    // solve the blue panel (TiO2, 420 nm window) — COMPLETE stays disabled
    setControl(blueRoot, ".ctl-material", "TiO2");
    setControl(blueRoot, ".ctl-d1", "46.55");
    setControl(blueRoot, ".ctl-n", "3");
    setControl(blueRoot, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(true);

    // solve the green panel (ZnS, 530 nm window) — COMPLETE unlocks
    setControl(greenRoot, ".ctl-material", "ZnS");
    setControl(greenRoot, ".ctl-d1", "74.45");
    setControl(greenRoot, ".ctl-n", "4");
    setControl(greenRoot, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(false);

    // live, not latched: moving off the win disables COMPLETE again
    setControl(blueRoot, ".ctl-theta", "20");
    expect(ctx.complete.disabled).toBe(true);

    level01.stop();
    expect(ctx.container.innerHTML).toBe("");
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
