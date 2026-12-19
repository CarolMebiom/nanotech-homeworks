// Command hub: stats on enter + menu wiring.
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress, resetProgress } from "../core/state.js";

export function hubStats(progress) {
  const done = progress.completed.filter(Boolean).length;
  return `${done} / ${progress.completed.length} MISSIONS COMPLETE`;
}

export function wireHub() {
  document.getElementById("btn-missions").addEventListener("click", () => showScene("missions"));
  document.getElementById("btn-codex").addEventListener("click", () => showScene("codex"));
  document.getElementById("btn-howto").addEventListener("click", () => showScene("howto"));
  document.getElementById("btn-credits").addEventListener("click", () => showScene("credits"));
  document.getElementById("btn-reset").addEventListener("click", () => {
    resetProgress();
    showScene("title");
  });
}

registerOnEnter("hub", () => {
  document.getElementById("hub-progress").textContent = hubStats(getProgress());
});
