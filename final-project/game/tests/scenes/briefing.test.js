import { beforeEach, describe, expect, it } from "vitest";
import {
  fillBriefing,
  getCurrentMission,
  getCurrentVariant,
  openBriefing,
} from "../../js/scenes/briefing.js";
import { MISSIONS, missionVariant } from "../../js/content/missions.js";

describe("fillBriefing", () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="screen" id="screen-briefing"></div>
      <span id="brief-header"></span><span id="brief-num"></span><span id="brief-tag"></span>
      <h2 id="brief-title"></h2><div id="brief-text"></div><div id="brief-objective"></div>
    `;
  });

  it("fills every field from the mission config", () => {
    fillBriefing(0);
    expect(document.getElementById("brief-header").textContent).toBe(
      "BRIEFING // " + MISSIONS[0].codename
    );
    expect(document.getElementById("brief-num").textContent).toBe("01");
    expect(document.getElementById("brief-tag").textContent).toBe(MISSIONS[0].phenomenon);
    expect(document.getElementById("brief-title").textContent).toBe(MISSIONS[0].title);
    expect(document.getElementById("brief-text").textContent).toBe(MISSIONS[0].brief);
    expect(document.getElementById("brief-objective").textContent).toBe(
      "OBJECTIVE: " + MISSIONS[0].objective
    );
  });

  it("defaults the final node to 03A for older callers", () => {
    const m = missionVariant(MISSIONS[2], "03A");
    fillBriefing(2);
    expect(document.getElementById("brief-num").textContent).toBe("03A");
    expect(document.getElementById("brief-title").textContent).toBe(m.title);
    expect(document.getElementById("brief-tag").textContent).toContain("GaN");
  });

  it("fills 03B with its own memristor briefing", () => {
    const m = missionVariant(MISSIONS[2], "03B");
    fillBriefing(2, MISSIONS, "03B");
    expect(document.getElementById("brief-num").textContent).toBe("03B");
    expect(document.getElementById("brief-title").textContent).toBe(m.title);
    expect(document.getElementById("brief-text").textContent).toBe(m.brief);
    expect(document.getElementById("brief-tag").textContent).toContain("Memristor");
  });

  it("remembers the selected variant for level launch and completion", () => {
    openBriefing(2, "03B");
    expect(getCurrentMission()).toBe(2);
    expect(getCurrentVariant()).toBe("03B");
    expect(document.getElementById("screen-briefing").classList.contains("active")).toBe(true);
    expect(document.getElementById("brief-num").textContent).toBe("03B");
  });
});
