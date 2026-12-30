import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderMissions } from "../../js/scenes/missions.js";
import { MISSIONS, playableLevels } from "../../js/content/missions.js";

function progress(overrides = {}) {
  return {
    unlocked: 2,
    completed: [true, false, false],
    level3: { completed: { "03A": false, "03B": false }, lastEnding: null },
    ...overrides,
  };
}

describe("renderMissions", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="mission-cards"></div>';
  });

  it("renders four playable cards from three progression nodes", () => {
    const wrap = document.getElementById("mission-cards");
    const count = renderMissions(wrap, MISSIONS, progress(), vi.fn());
    expect(MISSIONS).toHaveLength(3);
    expect(playableLevels(MISSIONS)).toHaveLength(4);
    expect(count).toBe(4);
    expect(wrap.querySelectorAll(".card")).toHaveLength(4);
    expect([...wrap.querySelectorAll(".tag")].map((tag) => tag.textContent)).toEqual([
      "MISSION 01",
      "MISSION 02",
      "MISSION 03A",
      "MISSION 03B",
    ]);
  });

  it("applies card classes for complete/ready/locked", () => {
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, progress(), vi.fn());
    const cards = wrap.querySelectorAll(".card");
    expect(cards[0].classList.contains("locked")).toBe(false);
    expect(cards[0].querySelector(".status").textContent).toBe("COMPLETE");
    expect(cards[1].classList.contains("locked")).toBe(false);
    expect(cards[1].querySelector(".status").textContent).toBe("READY ▸");
    expect(cards[2].classList.contains("locked")).toBe(true);
    expect(cards[3].classList.contains("locked")).toBe(true);
  });

  it("tracks 03A and 03B completion independently after either win", () => {
    const wrap = document.getElementById("mission-cards");
    renderMissions(
      wrap,
      MISSIONS,
      progress({
        unlocked: 3,
        completed: [true, true, true],
        level3: { completed: { "03A": true, "03B": false }, lastEnding: "sleep" },
      }),
      vi.fn()
    );
    const cards = wrap.querySelectorAll(".card");
    expect(cards[2].querySelector(".status").textContent).toBe("COMPLETE");
    expect(cards[3].querySelector(".status").textContent).toBe("READY ▸");
    expect(cards[3].classList.contains("locked")).toBe(false);
  });

  it("clicking a locked card does nothing", () => {
    const onOpen = vi.fn();
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, progress(), onOpen);
    wrap.querySelectorAll(".card")[2].click();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("clicking an unlocked regular card opens its briefing", () => {
    const onOpen = vi.fn();
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, progress(), onOpen);
    wrap.querySelectorAll(".card")[1].click();
    expect(onOpen).toHaveBeenCalledWith(1, null);
  });

  it("clicking 03B opens the shared final node with the 03B variant", () => {
    const onOpen = vi.fn();
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, progress({ unlocked: 3 }), onOpen);
    wrap.querySelectorAll(".card")[3].click();
    expect(onOpen).toHaveBeenCalledWith(2, "03B");
  });
});
