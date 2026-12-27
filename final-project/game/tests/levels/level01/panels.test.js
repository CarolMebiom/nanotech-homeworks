import { describe, expect, it, vi } from "vitest";
import { mountPanel } from "../../../js/levels/level01/blue/index.js";

// Acceptance 7: changing θ or any control in one panel never mutates any
// other panel's state. Two mounts of the panel module stand in for two
// side-by-side panels (the green/red panels will mirror this module).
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

function mountTwo() {
  document.body.innerHTML = '<div id="panel-a"></div><div id="panel-b"></div>';
  stubCanvas();
  const a = mountPanel(document.getElementById("panel-a"));
  const b = mountPanel(document.getElementById("panel-b"));
  return { a, b };
}

function setControl(rootId, selector, value) {
  const el = document.getElementById(rootId).querySelector(selector);
  el.value = value;
  el.dispatchEvent(new Event("input"));
}

describe("panel independence (acceptance 7)", () => {
  it("each mount starts from a fresh, separate state object", () => {
    const { a, b } = mountTwo();
    expect(a.getState()).toEqual(b.getState());
    expect(a.getState()).not.toBe(b.getState());
  });

  it("twisting every control in panel A leaves panel B's state and DOM untouched", () => {
    const { a, b } = mountTwo();
    const beforeB = b.getState();
    setControl("panel-a", ".ctl-theta", "25");
    setControl("panel-a", ".ctl-d1", "49");
    setControl("panel-a", ".ctl-n", "16");
    setControl("panel-a", ".ctl-material", "ZnS");
    expect(a.getState()).not.toEqual(beforeB); // panel A really changed
    expect(b.getState()).toEqual(beforeB); // panel B did not
    const rootB = document.getElementById("panel-b");
    expect(rootB.querySelector(".ro-theta").textContent).toBe("θ = 0°");
    expect(rootB.querySelector(".ro-d1").textContent).toBe("d1 = 44.00 nm");
    expect(rootB.querySelector(".ro-n").textContent).toBe("N=3 // 6 layers");
  });

  it("solving panel A never affects panel B's badge, hint, or state", () => {
    const { a, b } = mountTwo();
    setControl("panel-a", ".ctl-material", "TiO2");
    setControl("panel-a", ".ctl-d1", "46.55");
    setControl("panel-a", ".ctl-n", "3");
    setControl("panel-a", ".ctl-theta", "0");
    expect(a.isSolved()).toBe(true);
    expect(b.isSolved()).toBe(false);
    expect(document.getElementById("panel-a").querySelector(".panel-badge").hidden).toBe(false);
    expect(document.getElementById("panel-b").querySelector(".panel-badge").hidden).toBe(true);
    expect(document.getElementById("panel-b").querySelector(".panel-hint").hidden).toBe(true);
  });

  it("a decoy hint in panel A never leaks into panel B", () => {
    mountTwo();
    setControl("panel-a", ".ctl-material", "SiO2");
    expect(document.getElementById("panel-a").querySelector(".panel-hint").hidden).toBe(false);
    expect(document.getElementById("panel-b").querySelector(".panel-hint").hidden).toBe(true);
  });
});
