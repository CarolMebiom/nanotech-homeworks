// Boot: load saved progress, start the ambient background, show the title.
import { showScene } from "./core/scenes.js";
import { loadProgress } from "./core/state.js";
import { startBackground } from "./bg/background.js";
import "./scenes/codex.js";

loadProgress();
startBackground(document.getElementById("bg"));
showScene("title");
