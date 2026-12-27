import { describe, expect, it, vi } from "vitest";
import level01, { allPanelsSolved } from "../../../js/levels/level01/index.js";

// Page-container tests: the container mounts the registered panels side by
// side and drives COMPLETE MISSION from their aggregated solved flags.
// jsdom has no canvas 2D context, so getContext is stubbed.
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

function setup() {
  document.body.innerHTML = `
    <div id="level-panels"></div>
    <button id="btn-complete" disabled></button>
  `;
  stubCanvas();
  return {
    container: document.getElementById("level-panels"),
    complete: document.getElementById("btn-complete"),
  };
}

function setControl(root, selector, value) {
  const el = root.querySelector(selector);
  el.value = value;
  el.dispatchEvent(new Event("input"));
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

describe("page container", () => {
  it("mounts the blue panel and keeps COMPLETE disabled until it is solved", () => {
    const ctx = setup();
    level01.start(ctx);
    expect(ctx.container.querySelectorAll(".bragg-panel").length).toBe(1);
    expect(ctx.complete.disabled).toBe(true);

    const root = ctx.container.querySelector(".bragg-panel");
    setControl(root, ".ctl-material", "TiO2");
    setControl(root, ".ctl-d1", "46.55");
    setControl(root, ".ctl-n", "3");
    setControl(root, ".ctl-theta", "0");
    expect(ctx.complete.disabled).toBe(false);

    // live, not latched: moving off the win disables COMPLETE again
    setControl(root, ".ctl-theta", "20");
    expect(ctx.complete.disabled).toBe(true);

    level01.stop();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("stop() is safe to call when nothing is running", () => {
    level01.stop();
    const ctx = setup();
    level01.start(ctx);
    level01.stop();
    level01.stop(); // no throw
    expect(ctx.container.innerHTML).toBe("");
  });
});
