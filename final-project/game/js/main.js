// Boot: load saved progress, start background, wire all screens, show title.
import { showScene } from "./core/scenes.js";
import { getProgress, loadProgress } from "./core/state.js";
import { blip, loadSound } from "./core/audio.js";
import { startBackground } from "./bg/background.js";
import "./scenes/codex.js";
import { wireCutsceneControls } from "./scenes/cutscene.js";
import { wireEnding } from "./scenes/ending.js";
import { backTarget, wireTitle } from "./scenes/title.js";
import { wireHub } from "./scenes/hub.js";
import { wireMissions } from "./scenes/missions.js";
import { wireBriefing } from "./scenes/briefing.js";
import { wireLevel } from "./scenes/level.js";

loadProgress();
loadSound();
startBackground(document.getElementById("bg"));
// Every button click plays the short UI blip (no-op while sound is off).
document.addEventListener("click", (e) => {
  if (e.target.closest("button")) blip();
});
wireTitle();
wireHub();
wireMissions();
wireBriefing();
wireLevel();
wireCutsceneControls();
wireEnding();

document.getElementById("btn-codex-back").addEventListener("click", () => showScene("hub"));
document
  .getElementById("btn-howto-back")
  .addEventListener("click", () => showScene(backTarget(getProgress())));
document
  .getElementById("btn-credits-back")
  .addEventListener("click", () => showScene(backTarget(getProgress())));

showScene("title");
