import { describe, expect, it, vi } from "vitest";
import { OUTCOME_TEXT, SLIDER, TEXT } from "../../../../js/levels/level03/v1/config.js";
import { buildHud, hudModel, updateHud } from "../../../../js/levels/level03/v1/hud.js";

// Thresholds are physics-owned; tests use stand-in values. These tests assert
// the panel formatting and wiring, never the physics model itself.
const THRESHOLDS = { TShutdown: 398.15, IShutdown: 0.8, Ic: 0.84 };

function view(overrides = {}) {
  return {
    current: 0.5,
    steady: { I: 0.5, T: 321.9, P: 1.2, R: 4.5 },
    status: "dialing",
    outcome: null,
    thresholds: THRESHOLDS,
    ...overrides,
  };
}

describe("hudModel (pure)", () => {
  it("formats the live telemetry from the physics preview", () => {
    const m = hudModel(view());
    expect(m.current).toBe(TEXT.currentLabel + " 0.500 A");
    expect(m.temp).toBe(TEXT.tempLabel + " 48.8 °C");
    expect(m.power).toBe(TEXT.powerLabel + " 1.20 W");
    expect(m.resistance).toBe(TEXT.resistanceLabel + " 4.50 Ω");
    expect(m.shutdownRef).toBe(TEXT.shutdownRefLabel + " 125.0 °C");
    expect(m.sliderDisabled).toBe(false);
    expect(m.engageDisabled).toBe(false);
    expect(m.outcome).toBe(null);
  });

  it("shows NO STEADY STATE when the physics preview has no solution", () => {
    const m = hudModel(view({ steady: null }));
    expect(m.temp).toBe(TEXT.noSteadyState);
    expect(m.power).toBe("—");
    expect(m.resistance).toBe("—");
  });

  it("locks the controls once the status is won or destroyed", () => {
    expect(hudModel(view({ status: "won" })).sliderDisabled).toBe(true);
    expect(hudModel(view({ status: "destroyed" })).engageDisabled).toBe(true);
    expect(hudModel(view({ status: "dialing" })).engageDisabled).toBe(false);
  });

  it("carries the outcome banner text from the config", () => {
    const m = hudModel(view({ outcome: "runaway" }));
    expect(m.outcome.kind).toBe("runaway");
    expect(m.outcome.title).toBe(OUTCOME_TEXT.runaway.title);
    expect(m.outcome.hint).toBe(OUTCOME_TEXT.runaway.hint);
  });
});

describe("buildHud/updateHud (thin DOM layer)", () => {
  function setup() {
    document.body.innerHTML = `<div id="panel"></div>`;
    const panel = document.getElementById("panel");
    const handlers = { onCurrent: vi.fn(), onEngage: vi.fn() };
    const refs = buildHud(panel, handlers);
    return { panel, handlers, refs };
  }

  it("builds the static structure with the config texts and slider bounds", () => {
    const { panel, refs } = setup();
    expect(panel.textContent).toContain(TEXT.tag);
    expect(panel.textContent).toContain(TEXT.objective);
    expect(panel.textContent).toContain(TEXT.equation);
    expect(panel.textContent).toContain(TEXT.status);
    expect(panel.textContent).toContain(TEXT.controls);
    expect(refs.slider.min).toBe(String(SLIDER.min));
    expect(refs.slider.max).toBe(String(SLIDER.max));
    expect(refs.slider.step).toBe(String(SLIDER.step));
    expect(refs.slider.value).toBe(String(SLIDER.start));
    expect(refs.engage.textContent).toBe(TEXT.engageLabel);
  });

  it("applies a fresh model on updateHud", () => {
    const { refs } = setup();
    updateHud(refs, view({ current: 0.82, steady: { I: 0.82, T: 420, P: 6.4, R: 9.1 } }));
    expect(refs.current.textContent).toBe(TEXT.currentLabel + " 0.820 A");
    expect(refs.temp.textContent).toBe(TEXT.tempLabel + " 146.9 °C");
    updateHud(refs, view({ status: "destroyed", outcome: "runaway" }));
    expect(refs.slider.disabled).toBe(true);
    expect(refs.engage.disabled).toBe(true);
    expect(refs.outcome.textContent).toContain(OUTCOME_TEXT.runaway.title);
    expect(refs.outcome.className).toContain("l3-outcome-runaway");
  });

  it("clears the outcome banner when the model has no outcome", () => {
    const { refs } = setup();
    updateHud(refs, view({ outcome: "running" }));
    expect(refs.outcome.textContent).toContain(OUTCOME_TEXT.running.title);
    updateHud(refs, view());
    expect(refs.outcome.textContent).toBe("");
    expect(refs.outcome.className).toBe("l3-outcome");
  });

  it("forwards slider input and ENGAGE clicks to the handlers", () => {
    const { refs, handlers } = setup();
    refs.slider.value = "0.82";
    refs.slider.dispatchEvent(new Event("input"));
    expect(handlers.onCurrent).toHaveBeenCalledWith(0.82);
    refs.engage.click();
    expect(handlers.onEngage).toHaveBeenCalled();
  });
});
