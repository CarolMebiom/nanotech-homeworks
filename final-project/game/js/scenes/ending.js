// Final panel: renders the config-driven resolution and wires its exit button.
// The level flow decides when to show this scene; this module owns only the
// ending screen's content and navigation.
import { ENDING } from "../content/ending.js";
import { registerOnEnter, showScene } from "../core/scenes.js";

export function renderEnding() {
  document.getElementById("ending-header").textContent = ENDING.header;
  document.getElementById("ending-kicker").textContent = ENDING.kicker;
  document.getElementById("ending-title").textContent = ENDING.title;
  document.getElementById("ending-text").textContent = ENDING.text;
  document.getElementById("ending-footnote").textContent = ENDING.footnote;
}

export function wireEnding() {
  document.getElementById("btn-ending-back").addEventListener("click", () => showScene("title"));
}

registerOnEnter("ending", renderEnding);
