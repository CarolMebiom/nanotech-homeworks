// Final panel: renders the ending earned by 03A or 03B and wires its exit.
import { DEFAULT_ENDING, ENDINGS } from "../content/ending.js";
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress } from "../core/state.js";

export function renderEnding(endingId = getProgress().level3.lastEnding ?? DEFAULT_ENDING) {
  const key = ENDINGS[endingId] ? endingId : DEFAULT_ENDING;
  const ending = ENDINGS[key];
  document.getElementById("screen-ending").dataset.ending = key;
  document.getElementById("ending-header").textContent = ending.header;
  document.getElementById("ending-kicker").textContent = ending.kicker;
  document.getElementById("ending-title").textContent = ending.title;
  document.getElementById("ending-text").textContent = ending.text;
  document.getElementById("ending-footnote").textContent = ending.footnote;
}

export function wireEnding() {
  document.getElementById("btn-ending-back").addEventListener("click", () => showScene("title"));
}

registerOnEnter("ending", renderEnding);
