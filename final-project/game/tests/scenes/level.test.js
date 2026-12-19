import { beforeEach, describe, expect, it, vi } from "vitest";
import { openLevel, stopActiveLevel } from "../../js/scenes/level.js";
import { LEVELS } from "../../js/levels/registry.js";

function setupDom() {
  document.body.innerHTML = `
    <div class="screen" id="screen-level"></div>
    <span id="level-header"></span>
    <div id="level-play" style="display: none">
      <canvas id="game-canvas"></canvas>
      <div id="hud-objective"></div><div id="hud-readout"></div><div id="hud-t0"></div>
      <input id="slider-d" /><button id="btn-complete"></button>
    </div>
    <div id="level-empty" style="display: none"></div>
  `;
}

describe("openLevel", () => {
  beforeEach(() => {
    setupDom();
    LEVELS[0] = null;
    LEVELS[1] = null;
    LEVELS[2] = null;
    stopActiveLevel();
  });

  it("shows the encrypted placeholder when the mission has no level", () => {
    openLevel(1);
    expect(document.getElementById("level-empty").style.display).toBe("block");
    expect(document.getElementById("level-play").style.display).toBe("none");
    expect(document.getElementById("level-header").textContent).toContain("FOUNDRY RAID");
    expect(document.getElementById("screen-level").classList.contains("active")).toBe(true);
  });

  it("shows play mode and starts the level module when registered", () => {
    const start = vi.fn();
    const stop = vi.fn();
    LEVELS[0] = { start, stop };
    openLevel(0);
    expect(document.getElementById("level-play").style.display).toBe("block");
    expect(document.getElementById("level-empty").style.display).toBe("none");
    expect(start).toHaveBeenCalledTimes(1);
    const ctx = start.mock.calls[0][0];
    expect(ctx.canvas.id).toBe("game-canvas");
    expect(ctx.hud.complete.id).toBe("btn-complete");
    stopActiveLevel();
    expect(stop).toHaveBeenCalledTimes(1);
  });

  it("switching from play back to empty stops the active level", () => {
    const stop = vi.fn();
    LEVELS[0] = { start: vi.fn(), stop };
    openLevel(0);
    openLevel(1); // no level registered for mission 2
    expect(stop).toHaveBeenCalledTimes(1);
    expect(document.getElementById("level-empty").style.display).toBe("block");
  });
});
