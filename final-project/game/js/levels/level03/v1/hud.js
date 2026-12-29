// Level 03 v1 HUD: the control panel — objective text, HELIOS status line,
// live thermal telemetry (preview at the set current), slider, ENGAGE button
// and outcome banner. Words come from config.js (team-editable); physical
// quantities arrive from js/physics/level03.js via the caller. hudModel() is
// pure and unit-tested; buildHud/updateHud are the thin DOM layer. Styling
// (l3-* classes) arrives in L3-03.
import { OUTCOME_TEXT, SLIDER, TEXT } from "./config.js";
import { formatCurrent, formatPower, formatResistance, formatTempC } from "./rules.js";

// Pure: the dynamic parts of the panel, derived from play state — view =
// { current (A), steady (physics preview, null = none), status
// ("dialing"|"won"|"destroyed"), outcome (last ENGAGE result or null),
// thresholds (physics-derived; only TShutdown is displayed) }.
export function hudModel(view) {
  const locked = view.status !== "dialing";
  const noSteady = view.steady === null;
  return {
    current: TEXT.currentLabel + " " + formatCurrent(view.current),
    temp: noSteady ? TEXT.noSteadyState : TEXT.tempLabel + " " + formatTempC(view.steady.T),
    power: noSteady ? "—" : TEXT.powerLabel + " " + formatPower(view.steady.P),
    resistance: noSteady ? "—" : TEXT.resistanceLabel + " " + formatResistance(view.steady.R),
    shutdownRef: TEXT.shutdownRefLabel + " " + formatTempC(view.thresholds.TShutdown),
    sliderDisabled: locked,
    engageDisabled: locked,
    outcome: view.outcome ? { kind: view.outcome, ...OUTCOME_TEXT[view.outcome] } : null,
  };
}

// Thin DOM layer. buildHud(panel, handlers) creates the structure (static
// texts are set once — they never change during play) and returns refs;
// updateHud(refs, view) applies a fresh hudModel. handlers: { onCurrent(I),
// onEngage() }.
export function buildHud(panel, handlers) {
  panel.innerHTML = "";
  const el = (cls, text) => {
    const node = document.createElement("div");
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const refs = {
    current: el("l3-stat"),
    temp: el("l3-stat"),
    power: el("l3-stat"),
    resistance: el("l3-stat"),
    shutdownRef: el("l3-stat l3-dim"),
    slider: document.createElement("input"),
    engage: document.createElement("button"),
    outcome: el("l3-outcome"),
  };
  refs.slider.type = "range";
  refs.slider.className = "l3-slider";
  refs.slider.min = String(SLIDER.min);
  refs.slider.max = String(SLIDER.max);
  refs.slider.step = String(SLIDER.step);
  refs.slider.value = String(SLIDER.start);
  refs.slider.addEventListener("input", () => handlers.onCurrent(Number(refs.slider.value)));
  refs.engage.type = "button";
  refs.engage.className = "btn primary l3-engage";
  refs.engage.textContent = TEXT.engageLabel;
  refs.engage.addEventListener("click", handlers.onEngage);
  const telemetry = el("l3-telemetry");
  telemetry.append(
    el("l3-tag", TEXT.telemetryTag),
    refs.current,
    refs.temp,
    refs.power,
    refs.resistance,
    refs.shutdownRef
  );
  panel.append(
    el("l3-tag", TEXT.tag),
    el("l3-title", TEXT.title),
    el("l3-section", TEXT.objectiveSection),
    el("l3-text", TEXT.objective),
    el("l3-equation", TEXT.equation),
    el("l3-section", TEXT.statusSection),
    el("l3-text l3-helios", TEXT.status),
    telemetry,
    refs.slider,
    refs.engage,
    refs.outcome,
    el("l3-controls", TEXT.controls)
  );
  return refs;
}

export function updateHud(refs, view) {
  const m = hudModel(view);
  refs.current.textContent = m.current;
  refs.temp.textContent = m.temp;
  refs.power.textContent = m.power;
  refs.resistance.textContent = m.resistance;
  refs.shutdownRef.textContent = m.shutdownRef;
  refs.slider.disabled = m.sliderDisabled;
  refs.engage.disabled = m.engageDisabled;
  refs.outcome.textContent = m.outcome ? m.outcome.title + " — " + m.outcome.hint : "";
  refs.outcome.className = m.outcome
    ? "l3-outcome show l3-outcome-" + m.outcome.kind
    : "l3-outcome";
}
