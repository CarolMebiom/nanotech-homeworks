// Boot: load saved progress and show the title screen.
import { showScene } from "./core/scenes.js";
import { loadProgress } from "./core/state.js";

loadProgress();
showScene("title");
