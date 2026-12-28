import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Physics is always mocked in tests (team-owned domain): the drift stub is
// replaced by a spy so the wiring can be asserted without testing physics.
vi.mock("../../../js/physics/level02.js", () => ({
  driftAcceleration: vi.fn(() => ({ ax: 0, ay: 0 })),
}));

import { driftAcceleration } from "../../../js/physics/level02.js";
import level02 from "../../../js/levels/level02/index.js";

let rafCb = null;

function setupDom() {
  document.body.innerHTML = `<div id="container"></div><button id="complete"></button>`;
  return {
    container: document.getElementById("container"),
    complete: document.getElementById("complete"),
  };
}

function hudText(container) {
  return container.querySelector(".l2-hud").textContent;
}

beforeEach(() => {
  rafCb = null;
  vi.stubGlobal(
    "requestAnimationFrame",
    vi.fn((cb) => {
      rafCb = cb;
      return 1;
    })
  );
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});

afterEach(() => {
  level02.stop();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("level02 mount", () => {
  it("mounts the canvas and telemetry with the stage 1 state", () => {
    const ctx = setupDom();
    level02.start(ctx);
    const canvas = ctx.container.querySelector("canvas");
    expect(canvas).toBeTruthy();
    expect(canvas.width).toBe(510);
    expect(canvas.height).toBe(600);
    expect(hudText(ctx.container)).toContain("// PHASE 01: SELF-ASSEMBLY");
    expect(hudText(ctx.container)).toContain("Goal: AB 0/2  CD 0/2");
    expect(hudText(ctx.container)).toContain("Shots: 30");
    expect(hudText(ctx.container)).toContain("Ammo: A");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("starts the render loop via requestAnimationFrame", () => {
    const ctx = setupDom();
    level02.start(ctx);
    expect(typeof rafCb).toBe("function");
  });
});

describe("level02 input", () => {
  it("injects a shot on canvas mousedown", () => {
    const ctx = setupDom();
    level02.start(ctx);
    ctx.container.querySelector("canvas").dispatchEvent(new MouseEvent("mousedown"));
    expect(hudText(ctx.container)).toContain("Shots: 29");
  });

  it("injects a shot on SPACE", () => {
    const ctx = setupDom();
    level02.start(ctx);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: " " }));
    expect(hudText(ctx.container)).toContain("Shots: 29");
  });

  it("selects ammo with number keys and ignores out-of-range digits", () => {
    const ctx = setupDom();
    level02.start(ctx);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    expect(hudText(ctx.container)).toContain("Ammo: B");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "9" }));
    expect(hudText(ctx.container)).toContain("Ammo: B");
  });

  it("resets the stage on R", () => {
    const ctx = setupDom();
    level02.start(ctx);
    ctx.container.querySelector("canvas").dispatchEvent(new MouseEvent("mousedown"));
    expect(hudText(ctx.container)).toContain("Shots: 29");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    expect(hudText(ctx.container)).toContain("Shots: 30");
  });
});

describe("level02 loop wiring", () => {
  it("consults the team-owned drift model every step (mocked physics)", () => {
    const ctx = setupDom();
    level02.start(ctx);
    rafCb(); // one frame: update + draw
    expect(driftAcceleration).toHaveBeenCalled();
    // stage 1 carries the "none" countermeasure key
    expect(driftAcceleration.mock.calls.some((call) => call[2] === "none")).toBe(true);
  });
});

describe("level02 stop", () => {
  it("cleans up the DOM, the loop and the listeners", () => {
    const ctx = setupDom();
    level02.start(ctx);
    level02.stop();
    expect(ctx.container.innerHTML).toBe("");
    expect(cancelAnimationFrame).toHaveBeenCalled();
    // listeners are gone: input no longer reaches the level
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "2" }));
    expect(ctx.container.innerHTML).toBe("");
  });
});
