// Command hub: stats + clock on enter + menu wiring.
import { registerOnEnter, showScene } from "../core/scenes.js";
import { getProgress, resetProgress } from "../core/state.js";
import { blip, isSoundEnabled, soundLabel, toggleSound } from "../core/audio.js";

export function hubStats(progress) {
  const done = progress.completed.filter(Boolean).length;
  return `${done} / ${progress.completed.length} MISSIONS COMPLETE`;
}

// Pure hub clock: the story year is 2081, time is the player's local time.
export function clockText(date) {
  const hh = String(date.getHours()).padStart(2, "0");
  const mm = String(date.getMinutes()).padStart(2, "0");
  return `2081 // ${hh}:${mm}`;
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
  const soundBtn = document.getElementById("btn-sound");
  soundBtn.textContent = soundLabel(isSoundEnabled());
  soundBtn.addEventListener("click", () => {
    soundBtn.textContent = soundLabel(toggleSound());
    blip();
  });
  setInterval(() => {
    document.getElementById("hub-clock").textContent = clockText(new Date());
  }, 30000);
}

registerOnEnter("hub", () => {
  document.getElementById("hub-progress").textContent = hubStats(getProgress());
  document.getElementById("hub-clock").textContent = clockText(new Date());
});
