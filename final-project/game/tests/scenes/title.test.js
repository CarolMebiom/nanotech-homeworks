import { beforeEach, describe, expect, it } from "vitest";
import { backTarget, updateContinueVisibility } from "../../js/scenes/title.js";

describe("updateContinueVisibility (CONTINUE rule)", () => {
  beforeEach(() => {
    document.body.innerHTML = '<button id="btn-continue" style="display: none"></button>';
  });

  it("hides CONTINUE on fresh progress", () => {
    updateContinueVisibility({ unlocked: 1, completed: [false, false, false] });
    expect(document.getElementById("btn-continue").style.display).toBe("none");
  });

  it("shows CONTINUE when a mission is completed", () => {
    updateContinueVisibility({ unlocked: 2, completed: [true, false, false] });
    expect(document.getElementById("btn-continue").style.display).toBe("");
  });

  it("shows CONTINUE when more than one mission is unlocked", () => {
    updateContinueVisibility({ unlocked: 2, completed: [false, false, false] });
    expect(document.getElementById("btn-continue").style.display).toBe("");
  });
});

describe("backTarget", () => {
  it("goes to title on fresh progress", () => {
    expect(backTarget({ unlocked: 1, completed: [false, false, false] })).toBe("title");
  });

  it("goes to hub once there is progress", () => {
    expect(backTarget({ unlocked: 2, completed: [true, false, false] })).toBe("hub");
  });
});
