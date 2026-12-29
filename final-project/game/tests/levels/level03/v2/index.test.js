import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Physics is always mocked in tests (team-owned domain): the G ↔ x conversion
// becomes an identity-style mapping (x stored as a µS number, conductance
// returns siemens) and the crossbar pulse / read are controllable spies, so
// the wiring can be asserted without testing physics.
vi.mock("../../../../js/physics/level03v2.js", () => ({
  PARAMS: { writeThreshold: 1.0 },
  conductance: vi.fn((x) => x * 1e-6),
  stateFromConductance: vi.fn((G) => G * 1e6),
  pulseCrossbar: vi.fn(),
  readCell: vi.fn(() => 0),
}));

import { pulseCrossbar, readCell } from "../../../../js/physics/level03v2.js";
import { GAME, OUTCOME_TEXT, TEXT } from "../../../../js/levels/level03/v2/config.js";
import v2 from "../../../../js/levels/level03/v2/index.js";

function setupDom() {
  document.body.innerHTML = `<div id="container"></div><button id="complete"></button>`;
  return {
    container: document.getElementById("container"),
    complete: document.getElementById("complete"),
  };
}

function panelText(container) {
  return container.querySelector(".l3v2-panel").textContent;
}

function clickPulse(container) {
  container.querySelector(".l3v2-pulse").click();
}

function setSlider(container, cls, value) {
  const slider = container.querySelector(cls);
  slider.value = String(value);
  slider.dispatchEvent(new Event("input"));
}

function setCellInputs(container, row, col) {
  const inputs = container.querySelectorAll(".l3v2-cellinput");
  inputs[0].value = String(row);
  inputs[1].value = String(col);
  inputs[0].dispatchEvent(new Event("change"));
}

// Mock pulse that overwrites specific cells (0-indexed) with new states
// (mocked world: state = conductance in µS).
function mockPulseSets(sets) {
  pulseCrossbar.mockImplementation((xs) =>
    xs.map((line, r) =>
      line.map((x, c) => {
        const hit = sets.find(([sr, sc]) => sr === r && sc === c);
        return hit ? hit[2] : x;
      })
    )
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  pulseCrossbar.mockImplementation((xs) => xs); // identity: no write
  readCell.mockImplementation(() => 0);
});

afterEach(() => {
  v2.stop();
});

describe("level03 v2 mount", () => {
  it("mounts the panel + canvas, shows the start telemetry, COMPLETE disabled", () => {
    const ctx = setupDom();
    v2.start(ctx);
    expect(ctx.container.querySelector(".l3v2-panel")).toBeTruthy();
    const canvas = ctx.container.querySelector(".l3v2-canvas");
    expect(canvas.width).toBe(460);
    expect(canvas.height).toBe(460);
    expect(panelText(ctx.container)).toContain(TEXT.plusLabel + " 80.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.minusLabel + " 20.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.weightLabel + " 60.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.stageNames[1]);
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 0/3");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("scales the canvas backing store for HiDPI displays (devicePixelRatio)", () => {
    const ctx = setupDom();
    Object.defineProperty(window, "devicePixelRatio", { value: 2, configurable: true });
    try {
      v2.start(ctx);
      const canvas = ctx.container.querySelector(".l3v2-canvas");
      expect(canvas.width).toBe(920);
      expect(canvas.height).toBe(920);
    } finally {
      Object.defineProperty(window, "devicePixelRatio", { value: 1, configurable: true });
    }
  });
});

describe("level03 v2 controls → physics wiring", () => {
  it("pulses the selected cell with polarity × voltage and width in seconds", () => {
    const ctx = setupDom();
    v2.start(ctx);
    setCellInputs(ctx.container, 3, 4); // 1-indexed UI -> 0-indexed (2, 3)
    setSlider(ctx.container, ".l3-slider", 2.0); // voltage slider (first .l3-slider)
    clickPulse(ctx.container);
    expect(pulseCrossbar).toHaveBeenCalledTimes(1);
    const [xs, row, col, v, dt] = pulseCrossbar.mock.calls[0];
    expect(row).toBe(2);
    expect(col).toBe(3);
    expect(v).toBe(2.0);
    expect(dt).toBeCloseTo(GAME.widthMs.start * 1e-3, 12);
    expect(xs.length).toBe(GAME.gridN);
  });

  it("the polarity toggle flips the pulse sign and the width slider sets dt", () => {
    const ctx = setupDom();
    v2.start(ctx);
    ctx.container.querySelector(".l3v2-polarity").click();
    const sliders = ctx.container.querySelectorAll(".l3-slider");
    sliders[1].value = "0.5"; // width slider
    sliders[1].dispatchEvent(new Event("input"));
    clickPulse(ctx.container);
    const [, , , v, dt] = pulseCrossbar.mock.calls[0];
    expect(v).toBe(-GAME.voltage.start);
    expect(dt).toBeCloseTo(0.5e-3, 12);
    expect(panelText(ctx.container)).toContain(TEXT.polarityLower);
  });

  it("shows the BELOW THRESHOLD banner when the pulse changes nothing", () => {
    const ctx = setupDom();
    v2.start(ctx);
    clickPulse(ctx.container); // identity mock -> no change
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.nowrite.title);
    expect(ctx.complete.disabled).toBe(true);
  });
});

describe("level03 v2 pulse outcomes", () => {
  it("a clean pulse shows PULSE APPLIED with the new weight and total", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([[1, 1, 70]]); // G⁺ 80 -> 70 µS
    clickPulse(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.pulse.title);
    expect(panelText(ctx.container)).toContain("W = 50.0 µS");
    expect(panelText(ctx.container)).toContain("total = 90.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.plusLabel + " 70.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 0/3");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("wakes trap 2 at |W| ≤ 40 µS: stage line, stage-up note, slider unlocks to 3 V", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([[1, 1, 70]]); // W 60 -> 50, clean
    clickPulse(ctx.container);
    mockPulseSets([[1, 4, 30]]); // G⁻ 20 -> 30 -> W = 40, total back to 100
    clickPulse(ctx.container);
    expect(panelText(ctx.container)).toContain(TEXT.stageNames[2]);
    expect(panelText(ctx.container)).toContain(TEXT.stageUpNote);
    expect(ctx.container.querySelector(".l3-slider").max).toBe(String(GAME.voltage.max));
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 0/3");
  });

  it("a >14% total jump raises an integrity alarm with the count", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([[1, 1, 45]]); // total 100 -> 65 µS: 35% jump
    clickPulse(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.alarm.title);
    expect(panelText(ctx.container)).toContain("(1/3)");
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 1/3");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("three alarms lose the run; a small |W| outside the band does NOT win", () => {
    const ctx = setupDom();
    v2.start(ctx);
    // Every pulse drops G⁺ by 30 µS (floor 10): 80 -> 50 -> 20 -> 10.
    pulseCrossbar.mockImplementation((xs) =>
      xs.map((line, r) => line.map((x, c) => (r === 1 && c === 1 ? Math.max(10, x - 30) : x)))
    );
    clickPulse(ctx.container); // total 70, alarm 1, W = 30
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 1/3");
    clickPulse(ctx.container); // total 40, alarm 2, W = 0 — outside the band!
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 2/3");
    expect(panelText(ctx.container)).not.toContain(OUTCOME_TEXT.win.title);
    expect(ctx.complete.disabled).toBe(true);
    expect(ctx.container.querySelector(".l3v2-pulse").disabled).toBe(false);
    clickPulse(ctx.container); // total 30, alarm 3 -> lost
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.lost.title);
    expect(ctx.container.querySelector(".l3v2-pulse").disabled).toBe(true);
    expect(ctx.complete.disabled).toBe(true);
  });

  it("a win inside the band unlocks COMPLETE and locks the controls", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([
      [1, 1, 52],
      [1, 4, 48],
    ]); // W = 4 µS, total = 100 µS (in band)
    clickPulse(ctx.container);
    expect(panelText(ctx.container)).toContain(OUTCOME_TEXT.win.title);
    expect(ctx.complete.disabled).toBe(false);
    expect(ctx.container.querySelector(".l3v2-pulse").disabled).toBe(true);
    // further pulses are ignored once the run is over
    const calls = pulseCrossbar.mock.calls.length;
    clickPulse(ctx.container);
    expect(pulseCrossbar.mock.calls.length).toBe(calls);
    expect(ctx.complete.disabled).toBe(false);
  });
});

describe("level03 v2 stage 3 sneak telemetry", () => {
  it("shows measured readouts with sneak meters and toggles the read path", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([[1, 1, 30]]); // W = 10 µS -> stage 3 (alarm 1 on the way)
    readCell.mockImplementation((xs, r, c) => (r === 1 && c === 1 ? 60e-6 : 28e-6));
    clickPulse(ctx.container);
    expect(panelText(ctx.container)).toContain(TEXT.stageNames[3]);
    expect(panelText(ctx.container)).toContain(TEXT.measuredNote);
    expect(panelText(ctx.container)).toContain(TEXT.plusLabel + " 60.0 µS");
    expect(panelText(ctx.container)).toContain("[sneak: MED]"); // 60 - 30 = 30 µS
    expect(panelText(ctx.container)).toContain("[sneak: LOW]"); // 28 - 20 = 8 µS
    const readPathBtn = ctx.container.querySelector(".l3v2-readpath");
    expect(readPathBtn.style.display).toBe("");
    expect(readPathBtn.textContent).toBe(TEXT.readPathLabel + ": " + TEXT.colPathLabel);
    readPathBtn.click();
    expect(readCell.mock.calls.some((call) => call[3] === "row")).toBe(true);
    expect(readPathBtn.textContent).toBe(TEXT.readPathLabel + ": " + TEXT.rowPathLabel);
  });

  it("hides the read-path toggle before stage 3", () => {
    const ctx = setupDom();
    v2.start(ctx);
    expect(ctx.container.querySelector(".l3v2-readpath").style.display).toBe("none");
    expect(panelText(ctx.container)).toContain(TEXT.directNote);
  });
});

describe("level03 v2 reset and stop", () => {
  it("R resets after a win: start telemetry, stage 1, COMPLETE locked", () => {
    const ctx = setupDom();
    v2.start(ctx);
    mockPulseSets([
      [1, 1, 52],
      [1, 4, 48],
    ]);
    clickPulse(ctx.container);
    expect(ctx.complete.disabled).toBe(false);
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    expect(ctx.complete.disabled).toBe(true);
    expect(panelText(ctx.container)).toContain(TEXT.plusLabel + " 80.0 µS");
    expect(panelText(ctx.container)).toContain(TEXT.stageNames[1]);
    expect(panelText(ctx.container)).toContain(TEXT.alarmsLabel + " 0/3");
    expect(ctx.container.querySelector(".l3v2-pulse").disabled).toBe(false);
  });

  it("stop() cleans up the DOM and the keyboard listener", () => {
    const ctx = setupDom();
    v2.start(ctx);
    v2.stop();
    expect(ctx.container.innerHTML).toBe("");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "r" }));
    expect(ctx.container.innerHTML).toBe("");
  });
});
