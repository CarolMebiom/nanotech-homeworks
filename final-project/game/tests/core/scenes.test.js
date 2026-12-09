import { beforeEach, describe, expect, it, vi } from "vitest";
import { registerOnEnter, showScene } from "../../js/core/scenes.js";

describe("showScene", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="screen active" id="screen-title"></div>
      <div class="screen" id="screen-hub"></div>
      <div class="screen" id="screen-missions"></div>
    `;
  });

  it("activates only the requested screen", () => {
    showScene("hub");
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(true);
    expect(document.getElementById("screen-title").classList.contains("active")).toBe(false);
    expect(document.getElementById("screen-missions").classList.contains("active")).toBe(false);
  });

  it("switches between screens on repeated calls", () => {
    showScene("hub");
    showScene("missions");
    expect(document.getElementById("screen-hub").classList.contains("active")).toBe(false);
    expect(document.getElementById("screen-missions").classList.contains("active")).toBe(true);
  });

  it("fires the onEnter hook registered for that scene", () => {
    const hook = vi.fn();
    registerOnEnter("hub", hook);
    showScene("hub");
    expect(hook).toHaveBeenCalledTimes(1);
  });

  it("does not fire hooks of other scenes", () => {
    const hook = vi.fn();
    registerOnEnter("missions", hook);
    showScene("hub");
    expect(hook).not.toHaveBeenCalled();
  });
});
