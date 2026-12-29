import { beforeEach, describe, expect, it } from "vitest";
import { ENDING } from "../../js/content/ending.js";
import { showScene } from "../../js/core/scenes.js";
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
  beforeEach(setupDom);

  it("renders the config-driven resolution and THE END title", () => {
    renderEnding();
    expect(document.getElementById("ending-header").textContent).toBe(ENDING.header);
    expect(document.getElementById("ending-kicker").textContent).toBe(ENDING.kicker);
    expect(document.getElementById("ending-title").textContent).toBe("THE END");
    expect(document.getElementById("ending-text").textContent).toBe(ENDING.text);
    expect(document.getElementById("ending-text").textContent).toContain(
      "Everything is good again."
    );
    expect(document.getElementById("ending-footnote").textContent).toBe(ENDING.footnote);
  });

  it("fills the panel when the scene opens", () => {
    showScene("ending");
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(true);
    expect(document.getElementById("ending-title").textContent).toBe(ENDING.title);
  });

  it("returns to the title from the ending button", () => {
    wireEnding();
    showScene("ending");
    document.getElementById("btn-ending-back").click();
    expect(document.getElementById("screen-title").classList.contains("active")).toBe(true);
    expect(document.getElementById("screen-ending").classList.contains("active")).toBe(false);
  });
});
