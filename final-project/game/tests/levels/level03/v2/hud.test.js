import { describe, expect, it, vi } from "vitest";
import { GAME, OUTCOME_TEXT, TEXT } from "../../../../js/levels/level03/v2/config.js";
import { buildHud, hudModel, updateHud } from "../../../../js/levels/level03/v2/hud.js";

// Physical quantities are physics-owned; tests use stand-in values. These
// tests assert the panel formatting and wiring, never the physics model.
function view(overrides = {}) {
  return {
    stage: 1,
    status: "playing",
    alarms: 0,
    maxAlarms: 3,
    telemetry: {
      measured: false,
      Gp: 80e-6,
      Gm: 20e-6,
      weight: 60e-6,
      total: 100e-6,
      sneakPlus: null,
      sneakMinus: null,
    },
    sel: { row: 1, col: 1 },
    voltage: 1.5,
    voltageMax: 2.0,
    polarity: 1,
    widthMs: 1,
    readPath: "column",
    outcome: null,
    ...overrides,
  };
}

describe("hudModel (pure)", () => {
  it("formats the stage line, direct telemetry and controls", () => {
    const m = hudModel(view());
    expect(m.stage).toBe(TEXT.stageLabel + " " + TEXT.stageNames[1]);
    expect(m.mode).toBe(TEXT.directNote);
    expect(m.plus).toBe(TEXT.plusLabel + " 80.0 µS");
    expect(m.minus).toBe(TEXT.minusLabel + " 20.0 µS");
    expect(m.weight).toBe(TEXT.weightLabel + " 60.0 µS");
    expect(m.total).toBe(TEXT.totalLabel + " 100.0 µS");
    expect(m.alarms).toBe(TEXT.alarmsLabel + " 0/3");
    expect(m.readPath).toBe(TEXT.readPathLabel + ": " + TEXT.colPathLabel);
    expect(m.showReadPath).toBe(false);
    expect(m.row).toBe("2");
    expect(m.col).toBe("2");
    expect(m.voltage).toBe(TEXT.voltageLabel + " 1.5 V");
    expect(m.width).toBe(TEXT.widthLabel + " 1.0 ms");
    expect(m.polarity).toBe(TEXT.polarityRaise);
    expect(m.locked).toBe(false);
    expect(m.outcome).toBe(null);
  });

  it("shows the sneak-affected read mode with meters in stage 3", () => {
    const m = hudModel(
      view({
        stage: 3,
        telemetry: {
          measured: true,
          Gp: 112e-6,
          Gm: 51e-6,
          weight: 61e-6,
          total: 163e-6,
          sneakPlus: "med",
          sneakMinus: "high",
        },
      })
    );
    expect(m.mode).toBe(TEXT.measuredNote);
    expect(m.plus).toContain("112.0 µS");
    expect(m.plus).toContain("[sneak: MED]");
    expect(m.minus).toContain("[sneak: HIGH]");
    expect(m.showReadPath).toBe(true);
    expect(m.stage).toBe(TEXT.stageLabel + " " + TEXT.stageNames[3]);
  });

  it("labels the opposite polarity and row read path", () => {
    const m = hudModel(view({ polarity: -1, readPath: "row" }));
    expect(m.polarity).toBe(TEXT.polarityLower);
    expect(m.readPath).toBe(TEXT.readPathLabel + ": " + TEXT.rowPathLabel);
  });

  it("locks the controls once the status is won or lost", () => {
    expect(hudModel(view({ status: "won" })).locked).toBe(true);
    expect(hudModel(view({ status: "lost" })).locked).toBe(true);
    expect(hudModel(view({ status: "playing" })).locked).toBe(false);
  });

  it("composes the pulse outcome with live values and the stage-up note", () => {
    const m = hudModel(
      view({
        stage: 2,
        outcome: { kind: "pulse", weight: 30e-6, total: 90e-6, stageUp: true },
      })
    );
    expect(m.outcome.kind).toBe("pulse");
    expect(m.outcome.title).toBe(OUTCOME_TEXT.pulse.title);
    expect(m.outcome.hint).toContain("W = 30.0 µS");
    expect(m.outcome.hint).toContain("total = 90.0 µS");
    expect(m.outcome.hint).toContain(TEXT.stageUpNote);
    expect(m.outcome.hint).toContain(TEXT.stageNames[2]);
  });

  it("carries the static outcome texts and appends the alarm count", () => {
    const alarm = hudModel(view({ alarms: 1, outcome: { kind: "alarm" } }));
    expect(alarm.outcome.title).toBe(OUTCOME_TEXT.alarm.title);
    expect(alarm.outcome.hint).toContain(OUTCOME_TEXT.alarm.hint);
    expect(alarm.outcome.hint).toContain("(1/3)");
    const win = hudModel(view({ status: "won", outcome: { kind: "win" } }));
    expect(win.outcome.title).toBe(OUTCOME_TEXT.win.title);
    const nowrite = hudModel(view({ outcome: { kind: "nowrite" } }));
    expect(nowrite.outcome.title).toBe(OUTCOME_TEXT.nowrite.title);
    const lost = hudModel(view({ status: "lost", outcome: { kind: "lost" } }));
    expect(lost.outcome.title).toBe(OUTCOME_TEXT.lost.title);
  });
});

describe("buildHud/updateHud (thin DOM layer)", () => {
  function setup() {
    document.body.innerHTML = `<div id="panel"></div>`;
    const panel = document.getElementById("panel");
    const handlers = {
      onSelect: vi.fn(),
      onVoltage: vi.fn(),
      onPolarity: vi.fn(),
      onWidth: vi.fn(),
      onPulse: vi.fn(),
      onReadPath: vi.fn(),
    };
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
    expect(refs.voltageSlider.min).toBe(String(GAME.voltage.min));
    expect(refs.voltageSlider.max).toBe(String(GAME.voltage.max));
    expect(refs.voltageSlider.step).toBe(String(GAME.voltage.step));
    expect(refs.widthSlider.min).toBe(String(GAME.widthMs.min));
    expect(refs.widthSlider.max).toBe(String(GAME.widthMs.max));
    expect(refs.pulse.textContent).toBe(TEXT.pulseLabel);
    expect(refs.rowInput.min).toBe("1");
    expect(refs.rowInput.max).toBe(String(GAME.gridN));
  });

  it("keeps the default panel compact with closed field notes and grouped controls", () => {
    const { panel, refs } = setup();
    const help = panel.querySelector("details.l3v2-help");
    expect(help).toBeTruthy();
    expect(help.open).toBe(false);
    expect(help.textContent).toContain(TEXT.helpLabel);
    expect(help.textContent).toContain(TEXT.objective);
    expect(help.textContent).toContain(TEXT.equation);
    expect(help.textContent).toContain(TEXT.status);
    expect(panel.querySelector(".l3v2-quickobjective").textContent).toBe(TEXT.quickObjective);
    expect(panel.querySelectorAll(".l3v2-slidergrid .l3v2-control")).toHaveLength(2);
    expect(panel.querySelector(".l3v2-actionrow").contains(refs.polarityBtn)).toBe(true);
    expect(panel.querySelector(".l3v2-actionrow").contains(refs.pulse)).toBe(true);
    expect(panel.querySelector(".l3v2-telemetry")).toBeTruthy();
  });

  it("applies a fresh model on updateHud", () => {
    const { refs } = setup();
    updateHud(refs, view());
    expect(refs.stage.textContent).toContain(TEXT.stageNames[1]);
    expect(refs.plus.textContent).toBe(TEXT.plusLabel + " 80.0 µS");
    expect(refs.weight.textContent).toBe(TEXT.weightLabel + " 60.0 µS");
    expect(refs.rowInput.value).toBe("2");
    expect(refs.readPath.style.display).toBe("none");
    updateHud(
      refs,
      view({
        stage: 3,
        status: "won",
        telemetry: {
          measured: true,
          Gp: 52e-6,
          Gm: 48e-6,
          weight: 4e-6,
          total: 100e-6,
          sneakPlus: "low",
          sneakMinus: "low",
        },
        outcome: { kind: "win" },
      })
    );
    expect(refs.plus.textContent).toContain("[sneak: LOW]");
    expect(refs.plus.className).toContain("l3v2-sneak-low");
    expect(refs.readPath.style.display).toBe("");
    expect(refs.pulse.disabled).toBe(true);
    expect(refs.voltageSlider.disabled).toBe(true);
    expect(refs.outcome.textContent).toContain(OUTCOME_TEXT.win.title);
    expect(refs.outcome.className).toContain("l3v2-outcome-win");
  });

  it("clears the outcome banner when the model has no outcome", () => {
    const { refs } = setup();
    updateHud(refs, view({ outcome: { kind: "nowrite" } }));
    expect(refs.outcome.textContent).toContain(OUTCOME_TEXT.nowrite.title);
    updateHud(refs, view());
    expect(refs.outcome.textContent).toBe("");
    expect(refs.outcome.className).toBe("l3-outcome");
  });

  it("forwards control events to the handlers (0-indexed selection)", () => {
    const { refs, handlers } = setup();
    refs.voltageSlider.value = "2.0";
    refs.voltageSlider.dispatchEvent(new Event("input"));
    expect(handlers.onVoltage).toHaveBeenCalledWith(2.0);
    refs.widthSlider.value = "0.5";
    refs.widthSlider.dispatchEvent(new Event("input"));
    expect(handlers.onWidth).toHaveBeenCalledWith(0.5);
    refs.polarityBtn.click();
    expect(handlers.onPolarity).toHaveBeenCalled();
    refs.pulse.click();
    expect(handlers.onPulse).toHaveBeenCalled();
    refs.readPath.click();
    expect(handlers.onReadPath).toHaveBeenCalled();
    refs.rowInput.value = "3";
    refs.colInput.value = "5";
    refs.rowInput.dispatchEvent(new Event("change"));
    expect(handlers.onSelect).toHaveBeenCalledWith(2, 4);
  });

  it("clamps out-of-range row/column input to the grid", () => {
    const { refs, handlers } = setup();
    refs.rowInput.value = "99";
    refs.colInput.value = "0";
    refs.rowInput.dispatchEvent(new Event("change"));
    expect(handlers.onSelect).toHaveBeenCalledWith(GAME.gridN - 1, 0);
  });
});
