// Title screen: menu wiring + CONTINUE visibility rule.
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress, resetProgress } from "../core/state.js";
import { CUTSCENES } from "../content/cutscenes.js";
import { playCutscene } from "./cutscene.js";

// Where the how-to/credits "back" buttons return to.
export function backTarget(progress) {
  return progress.completed.some(Boolean) || progress.unlocked > 1 ? "hub" : "title";
}

export function updateContinueVisibility(progress = getProgress()) {
  const hasProgress = progress.completed.some(Boolean) || progress.unlocked > 1;
  document.getElementById("btn-continue").style.display = hasProgress ? "" : "none";
}

export function wireTitle() {
  document.getElementById("btn-new").addEventListener("click", () => {
    resetProgress();
    playCutscene(CUTSCENES.intro, "INCOMING TRANSMISSION", () => showScene("hub"));
  });
  document.getElementById("btn-continue").addEventListener("click", () => showScene("hub"));
  document.getElementById("btn-howto-title").addEventListener("click", () => showScene("howto"));
  document
    .getElementById("btn-credits-title")
    .addEventListener("click", () => showScene("credits"));
}

registerOnEnter("title", () => updateContinueVisibility());
