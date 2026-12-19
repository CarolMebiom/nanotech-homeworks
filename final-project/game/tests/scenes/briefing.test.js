import { beforeEach, describe, expect, it } from "vitest";
import { fillBriefing } from "../../js/scenes/briefing.js";
import { MISSIONS } from "../../js/content/missions.js";

describe("fillBriefing", () => {
  beforeEach(() => {
    document.body.innerHTML = `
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

  it("fills mission 3 with its own config", () => {
    fillBriefing(2);
    expect(document.getElementById("brief-num").textContent).toBe("03");
    expect(document.getElementById("brief-title").textContent).toBe(MISSIONS[2].title);
  });
});
