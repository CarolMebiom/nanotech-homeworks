// Level 03B HUD (implementation folder: v2): compact objective, collapsible
// field notes, trap stage, two-column telemetry, cell selector, grouped pulse
// controls and outcome banner. Words come from config.js (team-editable);
// physical quantities arrive from js/physics/level03v2.js via the caller.
// hudModel() is pure and unit-tested; buildHud/updateHud are the thin DOM
// layer. Styling: l3-* base classes + l3v2-* additions.
import { GAME, OUTCOME_TEXT, TEXT } from "./config.js";
import { formatMicroS, formatVolt, formatWidth } from "./rules.js";

// Pure: the dynamic parts of the panel, derived from play state.
// view = { stage (1|2|3), status ("playing"|"won"|"lost"), alarms, maxAlarms,
//   telemetry: { measured (bool), Gp, Gm, weight, total (S, displayed values),
//     sneakPlus, sneakMinus ("low"|"med"|"high"|null) },
//   sel: { row, col } (0-indexed), voltage, voltageMax, polarity (1|-1),
//   widthMs, readPath ("row"|"column"),
//   outcome: null | { kind ("pulse"|"nowrite"|"alarm"|"win"|"lost"),
//     weight, total, stageUp (bool) } }.
export function hudModel(view) {
  const t = view.telemetry;
  const locked = view.status !== "playing";
  const sneakTag = (level) =>
    level ? " [" + TEXT.sneakLabel + ": " + level.toUpperCase() + "]" : "";
  let outcome = null;
  if (view.outcome) {
    const o = view.outcome;
    if (o.kind === "pulse") {
      let hint =
        TEXT.pulseHintWeight +
        " = " +
        formatMicroS(o.weight) +
        " · " +
        TEXT.pulseHintTotal +
        " = " +
        formatMicroS(o.total);
      if (o.stageUp) hint += " — " + TEXT.stageUpNote + ": " + TEXT.stageNames[view.stage];
      outcome = { kind: o.kind, title: OUTCOME_TEXT.pulse.title, hint };
    } else {
      const text = OUTCOME_TEXT[o.kind];
      let hint = text.hint;
      if (o.kind === "alarm") hint += " (" + view.alarms + "/" + view.maxAlarms + ")";
      outcome = { kind: o.kind, title: text.title, hint };
    }
  }
  return {
    stage: TEXT.stageLabel + " " + TEXT.stageNames[view.stage],
    mode: t.measured ? TEXT.measuredNote : TEXT.directNote,
    plus: TEXT.plusLabel + " " + formatMicroS(t.Gp) + sneakTag(t.sneakPlus),
    minus: TEXT.minusLabel + " " + formatMicroS(t.Gm) + sneakTag(t.sneakMinus),
    weight: TEXT.weightLabel + " " + formatMicroS(t.weight),
    total: TEXT.totalLabel + " " + formatMicroS(t.total),
    alarms: TEXT.alarmsLabel + " " + view.alarms + "/" + view.maxAlarms,
    readPath:
      TEXT.readPathLabel + ": " + (view.readPath === "row" ? TEXT.rowPathLabel : TEXT.colPathLabel),
    showReadPath: t.measured,
    row: String(view.sel.row + 1),
    col: String(view.sel.col + 1),
    voltage: TEXT.voltageLabel + " " + formatVolt(view.voltage),
    voltageMax: view.voltageMax,
    width: TEXT.widthLabel + " " + formatWidth(view.widthMs),
    polarity: view.polarity > 0 ? TEXT.polarityRaise : TEXT.polarityLower,
    locked,
    outcome,
  };
}

// Thin DOM layer. buildHud(panel, handlers) creates the structure (static
// texts are set once) and returns refs; updateHud(refs, view) applies a fresh
// hudModel. handlers: { onSelect(row, col), onVoltage(v), onPolarity(),
// onWidth(ms), onPulse(), onReadPath() } — row/col are 0-indexed.
export function buildHud(panel, handlers) {
  panel.innerHTML = "";
  const el = (cls, text) => {
    const node = document.createElement("div");
    node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const refs = {
    stage: el("l3v2-stage"),
    mode: el("l3-stat l3-dim l3v2-mode"),
    plus: el("l3-stat"),
    minus: el("l3-stat"),
    weight: el("l3-stat"),
    total: el("l3-stat"),
    alarms: el("l3-stat l3v2-alarm"),
    readPath: document.createElement("button"),
    rowInput: document.createElement("input"),
    colInput: document.createElement("input"),
    voltageLabel: el("l3v2-controllabel"),
    voltageSlider: document.createElement("input"),
    polarityBtn: document.createElement("button"),
    widthLabel: el("l3v2-controllabel"),
    widthSlider: document.createElement("input"),
    pulse: document.createElement("button"),
    outcome: el("l3-outcome"),
  };

  refs.readPath.type = "button";
  refs.readPath.className = "btn small l3v2-readpath";
  refs.readPath.addEventListener("click", () => handlers.onReadPath());

  for (const input of [refs.rowInput, refs.colInput]) {
    input.type = "number";
    input.className = "l3v2-cellinput";
    input.min = "1";
    input.max = String(GAME.gridN);
    input.addEventListener("change", () => {
      const r = Math.min(GAME.gridN, Math.max(1, Number(refs.rowInput.value) || 1)) - 1;
      const c = Math.min(GAME.gridN, Math.max(1, Number(refs.colInput.value) || 1)) - 1;
      handlers.onSelect(r, c);
    });
  }

  refs.voltageSlider.type = "range";
  refs.voltageSlider.className = "l3-slider";
  refs.voltageSlider.min = String(GAME.voltage.min);
  refs.voltageSlider.max = String(GAME.voltage.max);
  refs.voltageSlider.step = String(GAME.voltage.step);
  refs.voltageSlider.value = String(GAME.voltage.start);
  refs.voltageSlider.addEventListener("input", () =>
    handlers.onVoltage(Number(refs.voltageSlider.value))
  );

  refs.polarityBtn.type = "button";
  refs.polarityBtn.className = "btn small l3v2-polarity";
  refs.polarityBtn.addEventListener("click", () => handlers.onPolarity());

  refs.widthSlider.type = "range";
  refs.widthSlider.className = "l3-slider";
  refs.widthSlider.min = String(GAME.widthMs.min);
  refs.widthSlider.max = String(GAME.widthMs.max);
  refs.widthSlider.step = String(GAME.widthMs.step);
  refs.widthSlider.value = String(GAME.widthMs.start);
  refs.widthSlider.addEventListener("input", () =>
    handlers.onWidth(Number(refs.widthSlider.value))
  );

  refs.pulse.type = "button";
  refs.pulse.className = "btn primary l3v2-pulse";
  refs.pulse.textContent = TEXT.pulseLabel;
  refs.pulse.addEventListener("click", () => handlers.onPulse());

  const telemetry = el("l3-telemetry l3v2-telemetry");
  telemetry.append(
    el("l3-tag", TEXT.telemetryTag),
    refs.mode,
    refs.plus,
    refs.minus,
    refs.weight,
    refs.total,
    refs.alarms,
    refs.readPath
  );
  const gridControls = el("l3v2-gridcontrols");
  gridControls.append(
    el("l3v2-controllabel", TEXT.rowLabel),
    refs.rowInput,
    el("l3v2-controllabel", TEXT.colLabel),
    refs.colInput
  );

  // Long rules remain available without making the default panel tall.
  const help = document.createElement("details");
  help.className = "l3v2-help";
  const summary = document.createElement("summary");
  summary.textContent = TEXT.helpLabel;
  help.append(
    summary,
    el("l3-section", TEXT.objectiveSection),
    el("l3-text", TEXT.objective),
    el("l3-equation", TEXT.equation),
    el("l3-section", TEXT.statusSection),
    el("l3-text l3-helios", TEXT.status)
  );

  const sliderControls = el("l3v2-slidergrid");
  const voltageControl = el("l3v2-control");
  voltageControl.append(refs.voltageLabel, refs.voltageSlider);
  const widthControl = el("l3v2-control");
  widthControl.append(refs.widthLabel, refs.widthSlider);
  sliderControls.append(voltageControl, widthControl);
  const actions = el("l3v2-actionrow");
  actions.append(refs.polarityBtn, refs.pulse);

  panel.append(
    el("l3-tag", TEXT.tag),
    el("l3-title", TEXT.title),
    el("l3-text l3v2-quickobjective", TEXT.quickObjective),
    help,
    refs.stage,
    telemetry,
    gridControls,
    sliderControls,
    actions,
    refs.outcome,
    el("l3-controls", TEXT.controls)
  );
  return refs;
}

export function updateHud(refs, view) {
  const m = hudModel(view);
  refs.stage.textContent = m.stage;
  refs.mode.textContent = m.mode;
  refs.plus.textContent = m.plus;
  refs.plus.className =
    "l3-stat" + (view.telemetry.sneakPlus ? " l3v2-sneak-" + view.telemetry.sneakPlus : "");
  refs.minus.textContent = m.minus;
  refs.minus.className =
    "l3-stat" + (view.telemetry.sneakMinus ? " l3v2-sneak-" + view.telemetry.sneakMinus : "");
  refs.weight.textContent = m.weight;
  refs.total.textContent = m.total;
  refs.alarms.textContent = m.alarms;
  refs.readPath.textContent = m.readPath;
  refs.readPath.style.display = m.showReadPath ? "" : "none";
  if (refs.rowInput.value !== m.row) refs.rowInput.value = m.row;
  if (refs.colInput.value !== m.col) refs.colInput.value = m.col;
  refs.voltageLabel.textContent = m.voltage;
  refs.voltageSlider.max = String(m.voltageMax);
  if (refs.voltageSlider.value !== String(view.voltage))
    refs.voltageSlider.value = String(view.voltage);
  refs.polarityBtn.textContent = m.polarity;
  refs.widthLabel.textContent = m.width;
  if (refs.widthSlider.value !== String(view.widthMs))
    refs.widthSlider.value = String(view.widthMs);
  const disabled = m.locked;
  refs.rowInput.disabled = disabled;
  refs.colInput.disabled = disabled;
  refs.voltageSlider.disabled = disabled;
  refs.polarityBtn.disabled = disabled;
  refs.widthSlider.disabled = disabled;
  refs.pulse.disabled = disabled;
  refs.readPath.disabled = disabled;
  refs.outcome.textContent = m.outcome ? m.outcome.title + " — " + m.outcome.hint : "";
  refs.outcome.className = m.outcome
    ? "l3-outcome show l3v2-outcome-" + m.outcome.kind
    : "l3-outcome";
}
