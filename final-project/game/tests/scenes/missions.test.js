import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderMissions } from "../../js/scenes/missions.js";
import { MISSIONS } from "../../js/content/missions.js";

const PROGRESS = { unlocked: 2, completed: [true, false, false] };

describe("renderMissions", () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="mission-cards"></div>';
  });

  it("renders one card per mission", () => {
    const wrap = document.getElementById("mission-cards");
    const count = renderMissions(wrap, MISSIONS, PROGRESS, vi.fn());
    expect(count).toBe(MISSIONS.length);
    expect(wrap.querySelectorAll(".card")).toHaveLength(MISSIONS.length);
  });

  it("applies card classes for complete/ready/locked", () => {
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, PROGRESS, vi.fn());
    const cards = wrap.querySelectorAll(".card");
    expect(cards[0].classList.contains("locked")).toBe(false); // COMPLETE
    expect(cards[0].querySelector(".status").textContent).toBe("COMPLETE");
    expect(cards[1].classList.contains("locked")).toBe(false); // READY
    expect(cards[1].querySelector(".status").textContent).toBe("READY ▸");
    expect(cards[2].classList.contains("locked")).toBe(true); // LOCKED
    expect(cards[2].querySelector(".status").textContent).toBe("LOCKED");
  });

  it("clicking a locked card does nothing", () => {
    const onOpen = vi.fn();
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, PROGRESS, onOpen);
    wrap.querySelectorAll(".card")[2].click();
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("clicking an unlocked card opens its briefing", () => {
    const onOpen = vi.fn();
    const wrap = document.getElementById("mission-cards");
    renderMissions(wrap, MISSIONS, PROGRESS, onOpen);
    wrap.querySelectorAll(".card")[1].click();
    expect(onOpen).toHaveBeenCalledWith(1);
  });
});
