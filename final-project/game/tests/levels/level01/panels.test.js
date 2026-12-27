import { describe, expect, it, vi } from "vitest";
import { mountPanel } from "../../../js/levels/level01/blue/index.js";
import { mountPanel as mountGreen } from "../../../js/levels/level01/green/index.js";
import { mountPanel as mountRed } from "../../../js/levels/level01/red/index.js";

// Acceptance 7: changing θ or any control in one panel never mutates any
// other panel's state. Two mounts of the panel module stand in for two
// side-by-side panels (the green/red panels will mirror this module).
// Mounts take explicit seeds so starts are deterministic in tests.
//
// jsdom has no canvas 2D context, so getContext is stubbed to let the
// panel's draw path run against a recording fake.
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

function mountTwo(seedA = 101, seedB = 202) {
  document.body.innerHTML = '<div id="panel-a"></div><div id="panel-b"></div>';
  stubCanvas();
  const a = mountPanel(document.getElementById("panel-a"), { seed: seedA });
  const b = mountPanel(document.getElementById("panel-b"), { seed: seedB });
  return { a, b };
}

function setControl(rootId, selector, value) {
  const el = document.getElementById(rootId).querySelector(selector);
  el.value = value;
  el.dispatchEvent(new Event("input"));
}

// Snapshot everything observable about a panel: state + rendered readouts.
function snapshot(rootId, handle) {
  const root = document.getElementById(rootId);
  return {
    state: handle.getState(),
    lambda: root.querySelector(".ro-lambda").textContent,
    r: root.querySelector(".ro-r").textContent,
    d1: root.querySelector(".ro-d1").textContent,
    theta: root.querySelector(".ro-theta").textContent,
    n: root.querySelector(".ro-n").textContent,
    badgeHidden: root.querySelector(".panel-badge").hidden,
    hintHidden: root.querySelector(".panel-hint").hidden,
    hintText: root.querySelector(".panel-hint").textContent,
  };
}

describe("panel independence (acceptance 7)", () => {
  it("each mount starts from a fresh, separate state object", () => {
    const { a, b } = mountTwo(7, 7); // same seed -> same start, different objects
    expect(a.getState()).toEqual(b.getState());
    expect(a.getState()).not.toBe(b.getState());
  });

  it("starts are randomized but never solved", () => {
    const { a, b } = mountTwo();
    expect(a.isSolved()).toBe(false);
    expect(b.isSolved()).toBe(false);
  });

  it("twisting every control in panel A leaves panel B completely untouched", () => {
    const { a, b } = mountTwo();
    const beforeB = snapshot("panel-b", b);
    setControl("panel-a", ".ctl-theta", "25");
    setControl("panel-a", ".ctl-d1", "49");
    setControl("panel-a", ".ctl-n", "16");
    setControl("panel-a", ".ctl-material", "ZnS");
    expect(a.getState()).not.toEqual(beforeB.state); // panel A really changed
    expect(snapshot("panel-b", b)).toEqual(beforeB); // panel B did not
  });

  it("solving panel A never affects panel B's badge, hint, or state", () => {
    const { a, b } = mountTwo();
    const beforeB = snapshot("panel-b", b);
    setControl("panel-a", ".ctl-material", "TiO2");
    setControl("panel-a", ".ctl-d1", "46.55");
    setControl("panel-a", ".ctl-n", "3");
    setControl("panel-a", ".ctl-theta", "0");
    expect(a.isSolved()).toBe(true);
    expect(b.isSolved()).toBe(false);
    expect(document.getElementById("panel-a").querySelector(".panel-badge").hidden).toBe(false);
    expect(snapshot("panel-b", b)).toEqual(beforeB);
  });

  it("a decoy hint in panel A never leaks into panel B", () => {
    const { b } = mountTwo();
    const beforeB = snapshot("panel-b", b);
    setControl("panel-a", ".ctl-material", "SiO2");
    expect(document.getElementById("panel-a").querySelector(".panel-hint").hidden).toBe(false);
    expect(snapshot("panel-b", b)).toEqual(beforeB);
  });
});

describe("blue ↔ green cross-panel independence (acceptance 7)", () => {
  function mountBlueGreen(seedBlue = 101, seedGreen = 202) {
    document.body.innerHTML = '<div id="panel-blue"></div><div id="panel-green"></div>';
    stubCanvas();
    const blue = mountPanel(document.getElementById("panel-blue"), { seed: seedBlue });
    const green = mountGreen(document.getElementById("panel-green"), { seed: seedGreen });
    return { blue, green };
  }

  it("twisting every green control leaves the blue panel completely untouched", () => {
    const { blue, green } = mountBlueGreen();
    const beforeBlue = snapshot("panel-blue", blue);
    const beforeGreenState = green.getState();
    setControl("panel-green", ".ctl-theta", "25");
    setControl("panel-green", ".ctl-d1", "80");
    setControl("panel-green", ".ctl-n", "16");
    setControl("panel-green", ".ctl-material", "TiO2");
    expect(green.getState()).not.toEqual(beforeGreenState); // green really changed
    expect(snapshot("panel-blue", blue)).toEqual(beforeBlue); // blue did not
  });

  it("twisting every blue control leaves the green panel completely untouched", () => {
    const { blue, green } = mountBlueGreen();
    const beforeGreen = snapshot("panel-green", green);
    const beforeBlueState = blue.getState();
    setControl("panel-blue", ".ctl-theta", "25");
    setControl("panel-blue", ".ctl-d1", "49");
    setControl("panel-blue", ".ctl-n", "16");
    setControl("panel-blue", ".ctl-material", "ZnS");
    expect(blue.getState()).not.toEqual(beforeBlueState); // blue really changed
    expect(snapshot("panel-green", green)).toEqual(beforeGreen); // green did not
  });

  it("solving the green panel never affects the blue panel's badge, hint, or state", () => {
    const { blue, green } = mountBlueGreen();
    const beforeBlue = snapshot("panel-blue", blue);
    setControl("panel-green", ".ctl-material", "ZnS");
    setControl("panel-green", ".ctl-d1", "74.45");
    setControl("panel-green", ".ctl-n", "4");
    setControl("panel-green", ".ctl-theta", "0");
    expect(green.isSolved()).toBe(true);
    expect(blue.isSolved()).toBe(false);
    expect(document.getElementById("panel-green").querySelector(".panel-badge").hidden).toBe(false);
    expect(document.getElementById("panel-blue").querySelector(".panel-badge").hidden).toBe(true);
    expect(snapshot("panel-blue", blue)).toEqual(beforeBlue);
  });

  it("each panel keeps its own accent, label, and calibration window", () => {
    mountBlueGreen();
    const blueRoot = document.getElementById("panel-blue");
    const greenRoot = document.getElementById("panel-green");
    expect(blueRoot.style.getPropertyValue("--accent")).toBe("#5b8fff");
    expect(greenRoot.style.getPropertyValue("--accent")).toBe("#4fd58a");
    expect(blueRoot.querySelector(".panel-label").textContent).toBe("BLUE // S CONES");
    expect(greenRoot.querySelector(".panel-label").textContent).toBe("GREEN // M CONES");
    expect(blueRoot.querySelector(".ro-cal").textContent).toBe("CAL 44–49 nm");
    expect(greenRoot.querySelector(".ro-cal").textContent).toBe("CAL 73–80 nm");
  });
});

describe("three-panel independence (acceptance 8)", () => {
  function mountThree(seedBlue = 101, seedGreen = 202, seedRed = 303) {
    document.body.innerHTML =
      '<div id="panel-blue"></div><div id="panel-green"></div><div id="panel-red"></div>';
    stubCanvas();
    const blue = mountPanel(document.getElementById("panel-blue"), { seed: seedBlue });
    const green = mountGreen(document.getElementById("panel-green"), { seed: seedGreen });
    const red = mountRed(document.getElementById("panel-red"), { seed: seedRed });
    return { blue, green, red };
  }

  it("twisting every red control leaves the blue and green panels completely untouched", () => {
    const { blue, green, red } = mountThree();
    const beforeBlue = snapshot("panel-blue", blue);
    const beforeGreen = snapshot("panel-green", green);
    const beforeRedState = red.getState();
    setControl("panel-red", ".ctl-theta", "25");
    setControl("panel-red", ".ctl-d1", "98");
    setControl("panel-red", ".ctl-n", "16");
    setControl("panel-red", ".ctl-material", "TiO2");
    expect(red.getState()).not.toEqual(beforeRedState); // red really changed
    expect(snapshot("panel-blue", blue)).toEqual(beforeBlue); // blue did not
    expect(snapshot("panel-green", green)).toEqual(beforeGreen); // green did not
  });

  it("twisting blue and green controls leaves the red panel completely untouched", () => {
    const { blue, green, red } = mountThree();
    const beforeRed = snapshot("panel-red", red);
    const beforeBlueState = blue.getState();
    const beforeGreenState = green.getState();
    setControl("panel-blue", ".ctl-theta", "25");
    setControl("panel-blue", ".ctl-d1", "49");
    setControl("panel-green", ".ctl-material", "TiO2");
    setControl("panel-green", ".ctl-n", "16");
    expect(blue.getState()).not.toEqual(beforeBlueState); // blue really changed
    expect(green.getState()).not.toEqual(beforeGreenState); // green really changed
    expect(snapshot("panel-red", red)).toEqual(beforeRed); // red did not
  });

  it("solving the red panel never affects the blue or green panels' badges or states", () => {
    const { blue, green, red } = mountThree();
    const beforeBlue = snapshot("panel-blue", blue);
    const beforeGreen = snapshot("panel-green", green);
    setControl("panel-red", ".ctl-material", "Si3N4");
    setControl("panel-red", ".ctl-d1", "94.8");
    setControl("panel-red", ".ctl-n", "9");
    setControl("panel-red", ".ctl-theta", "0");
    expect(red.isSolved()).toBe(true);
    expect(blue.isSolved()).toBe(false);
    expect(green.isSolved()).toBe(false);
    expect(document.getElementById("panel-red").querySelector(".panel-badge").hidden).toBe(false);
    expect(snapshot("panel-blue", blue)).toEqual(beforeBlue);
    expect(snapshot("panel-green", green)).toEqual(beforeGreen);
  });

  it("each of the three panels keeps its own accent, label, and calibration window", () => {
    mountThree();
    const blueRoot = document.getElementById("panel-blue");
    const greenRoot = document.getElementById("panel-green");
    const redRoot = document.getElementById("panel-red");
    expect(blueRoot.style.getPropertyValue("--accent")).toBe("#5b8fff");
    expect(greenRoot.style.getPropertyValue("--accent")).toBe("#4fd58a");
    expect(redRoot.style.getPropertyValue("--accent")).toBe("#ffd53d");
    expect(blueRoot.querySelector(".panel-label").textContent).toBe("BLUE // S CONES");
    expect(greenRoot.querySelector(".panel-label").textContent).toBe("GREEN // M CONES");
    expect(redRoot.querySelector(".panel-label").textContent).toBe("RED // L CONES");
    expect(blueRoot.querySelector(".ro-cal").textContent).toBe("CAL 44–49 nm");
    expect(greenRoot.querySelector(".ro-cal").textContent).toBe("CAL 73–80 nm");
    expect(redRoot.querySelector(".ro-cal").textContent).toBe("CAL 88–98 nm");
  });
});

describe("RE-ROLL START (explicit new start)", () => {
  it("draws a new, never-solved start, deterministically for a fixed seed", () => {
    const { a, b } = mountTwo(4242, 4242);
    const firstA = a.getState();
    document.getElementById("panel-a").querySelector(".panel-reroll").click();
    b.reroll();
    expect(a.getState()).toEqual(b.getState()); // same seed -> same re-roll sequence
    expect(a.getState()).not.toEqual(firstA);
    expect(a.isSolved()).toBe(false);
    expect(b.isSolved()).toBe(false);
    // controls followed the new state
    expect(document.getElementById("panel-a").querySelector(".ro-d1").textContent).toBe(
      `d1 = ${a.getState().d1.toFixed(2)} nm`
    );
  });
});
