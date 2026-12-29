import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Physics is always mocked in tests (team-owned domain): the stub is replaced
// by controllable spies so the wiring can be asserted without testing physics.
vi.mock("../../../../js/physics/level03.js", () => ({
  steadyState: vi.fn(),
  getThresholds: vi.fn(() => ({ TShutdown: 398.15, IShutdown: 0.8, Ic: 0.84 })),
  lifetimeRatio: vi.fn(() => 1),
}));

import { steadyState } from "../../../../js/physics/level03.js";
import { OUTCOME_TEXT, SLIDER, TEXT } from "../../../../js/levels/level03/v1/config.js";
import v1 from "../../../../js/levels/level03/v1/index.js";

function setupDom() {
  document.body.innerHTML = `<div id="container"></div><button id="complete"></button>`;
  return {
    container: document.getElementById("container"),
    complete: document.getElementById("complete"),
  };
}

function setSlider(container, value) {
  const slider = container.querySelector(".l3-slider");
  slider.value = String(value);
  slider.dispatchEvent(new Event("input"));
}

function engage(container) {
  container.querySelector(".l3-engage").click();
}

function panelText(container) {
  return container.querySelector(".l3-panel").textContent;
}

// Mock physics: a cool steady state below 0.8 A, a hot one inside the window,
// and no steady state (runaway) at or above 0.84 A.
function mockPhysics() {
  steadyState.mockImplementation((I) => {
    if (I >= 0.84) return null;
    if (I >= 0.8) return { I, T: 420, P: 6.4, R: 9.1 };
    return { I, T: 321.9, P: 1.2, R: 4.5 };
  });
}

beforeEach(() => {
  mockPhysics();
});

afterEach(() => {
  v1.stop();
  vi.clearAllMocks();
});

describe("level03 v1 mount", () => {
  it("mounts the panel, previews the start current and keeps COMPLETE disabled", () => {
    const ctx = setupDom();
    v1.start(ctx);
    expect(ctx.container.querySelector(".l3-panel")).toBeTruthy();
    expect(steadyState).toHaveBeenCalledWith(SLIDER.start);
    expect(panelText(ctx.container)).toContain(TEXT.currentLabel + " 0.500 A");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("mounts the cross-section canvas next to the panel", () => {
    const ctx = setupDom();
    v1.start(ctx);
    const canvas = ctx.container.querySelector(".l3-canvas");
    expect(canvas).toBeTruthy();
    expect(canvas.width).toBe(510);
    expect(canvas.height).toBe(340);
  });

  it("scales the canvas backing store for HiDPI displays (devicePixelRatio)", () => {
    const ctx = setupDom();
    Object.defineProperty(window, "devicePixelRatio", { value: 2, configurable: true });
    try {
      v1.start(ctx);
      const canvas = ctx.container.querySelector(".l3-canvas");
      expect(canvas.width).toBe(1020);
      expect(canvas.height).toBe(680);
    } finally {
      Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });
    }
  });
});

describe("level03 v1 dial + engage", () => {
  it("slider input re-previews the telemetry at the new current", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.82);
    expect(steadyState).toHaveBeenCalledWith(0.82);
    expect(panelText(ctx.container)).toContain(TEXT.currentLabel + " 0.820 A");
    expect(panelText(ctx.container)).toContain("146.9 °C");
  });

  it("ENGAGE below the window: HELIOS keeps running, still dialing", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.5);
    engage(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.running.title);
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".l3-slider").disabled).toBe(false);
  });

  it("ENGAGE inside the window: safe shutdown wins and unlocks COMPLETE", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.82);
    engage(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.shutdown.title);
    expect(ctx.complete.disabled).toBe(false);
    expect(ctx.container.querySelector(".l3-slider").disabled).toBe(true);
    expect(ctx.container.querySelector(".l3-engage").disabled).toBe(true);
  });

  it("ENGAGE at a runaway current: transistor destroyed, COMPLETE stays locked", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.9);
    engage(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.runaway.title);
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".l3-engage").disabled).toBe(true);
  });

  it("re-dialing after a 'running' outcome dismisses the banner", () => {
    const ctx = setupDom();
    v1.start(ctx);
    engage(ctx.container); // at the start current 0.5 -> running
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.running.title);
    setSlider(ctx.container, 0.6);
    expect(panelText(ctx.container)).not.toContain(OUTCOME_TEXT.running.title);
  });

  it("R resets after a failure: dialing again, COMPLETE locked, slider at start", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.9);
    engage(ctx.container); // runaway -> destroyed
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    expect(ctx.container.querySelector(".l3-slider").disabled).toBe(false);
    expect(ctx.container.querySelector(".l3-slider").value).toBe(String(SLIDER.start));
    expect(panelText(ctx.container)).not.toContain(OUTCOME_TEXT.runaway.title);
    expect(ctx.complete.disabled).toBe(true);
  });

  it("R after a win replays: COMPLETE locks again until the next win", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.82);
    engage(ctx.container); // win
    expect(ctx.complete.disabled).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "R" }));
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".l3-slider").disabled).toBe(false);
  });

  it("ENGAGE does nothing once the round is over", () => {
    const ctx = setupDom();
    v1.start(ctx);
    setSlider(ctx.container, 0.82);
    engage(ctx.container); // win
    const calls = steadyState.mock.calls.length;
    engage(ctx.container); // disabled button + status guard: no new physics call
    expect(steadyState.mock.calls.length).toBe(calls);
    expect(ctx.complete.disabled).toBe(false);
  });
});

describe("level03 v1 stop", () => {
  it("cleans up the DOM and the keyboard listener", () => {
    const ctx = setupDom();
    v1.start(ctx);
    v1.stop();
    expect(ctx.container.innerHTML).toBe("");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    expect(ctx.container.innerHTML).toBe("");
  });
});
