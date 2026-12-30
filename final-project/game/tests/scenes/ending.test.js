import { beforeEach, describe, expect, it } from "vitest";
import { ENDINGS } from "../../js/content/ending.js";
import { showScene } from "../../js/core/scenes.js";
import { completeMission, loadProgress, resetProgress } from "../../js/core/state.js";
import { renderEnding, wireEnding } from "../../js/scenes/ending.js";

function setupDom() {
  document.body.innerHTML = `
    <div class="screen" id="screen-ending"></div>
    <div class="screen" id="screen-title"></div>
    <span id="ending-header"></span>
    <span id="ending-kicker"></span>
    <h2 id="ending-title"></h2>
    <div id="ending-text"></div>
    <div id="ending-footnote"></div>
    <button id="btn-ending-back"></button>
  `;
}

describe("ending scene", () => {
  beforeEach(() => {
    localStorage.clear();
    resetProgress();
    setupDom();
  });

  it("renders the 03A protected-sleep resolution", () => {
    renderEnding("sleep");
    const ending = ENDINGS.sleep;
    expect(document.getElementById("screen-ending").dataset.ending).toBe("sleep");
    expect(document.getElementById("ending-header").textContent).toBe(ending.header);
    expect(document.getElementById("ending-kicker").textContent).toBe(ending.kicker);
    expect(document.getElementById("ending-title").textContent).toBe(ending.title);
    expect(document.getElementById("ending-text").textContent).toBe(ending.text);
    expect(document.getElementById("ending-text").textContent).toContain("bad actor");
    expect(document.getElementById("ending-text").textContent).toContain("wake");
    expect(document.getElementById("ending-footnote").textContent).toBe(ending.footnote);
  });

  it("renders the distinct 03B permanent-erasure resolution and collateral loss", () => {
    renderEnding("erasure");
    const ending = ENDINGS.erasure;
    expect(document.getElementById("screen-ending").dataset.ending).toBe("erasure");
    expect(document.getElementById("ending-title").textContent).toBe(ending.title);
    expect(document.getElementById("ending-title").textContent).not.toBe(ENDINGS.sleep.title);
    expect(document.getElementById("ending-text").textContent).toBe(ending.text);
    expect(document.getElementById("ending-text").textContent).toContain("not asleep");
    expect(document.getElementById("ending-text").textContent).toContain(
      "network and infrastructure optimization"
    );
    expect(document.getElementById("ending-text").textContent).toContain("electric grid");
  });

  it("uses the persisted 03B ending when the scene opens", () => {
    completeMission(2, { variant: "03B", ending: "erasure" });
    showScene("ending");
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(true);
    expect(document.getElementById("ending-title").textContent).toBe(ENDINGS.erasure.title);
  });

  it("restores the selected ending after a reload", () => {
    completeMission(2, { variant: "03A", ending: "sleep" });
    loadProgress();
    renderEnding();
    expect(document.getElementById("ending-title").textContent).toBe(ENDINGS.sleep.title);
  });

  it("returns to the title from the ending button", () => {
    wireEnding();
    showScene("ending");
    document.getElementById("btn-ending-back").click();
    expect(document.getElementById("screen-title").classList.contains("active")).toBe(true);
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(false);
  });
});
