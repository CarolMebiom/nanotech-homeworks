import { afterEach, describe, expect, it, vi } from "vitest";
import level03 from "../../../js/levels/level03/index.js";

function setupDom() {
  document.body.innerHTML = `<div id="container"></div><button id="complete"></button>`;
  return {
    container: document.getElementById("container"),
    complete: document.getElementById("complete"),
  };
}

function fakeModule() {
  return { start: vi.fn(), stop: vi.fn() };
}

afterEach(() => {
  level03.stop(); // module-level mount state must not leak between tests
});

describe("level03 container: version flag dispatch", () => {
  it("mounts the real v1 core by default (no flag)", () => {
    const ctx = setupDom();
    level03.start(ctx, "");
    expect(ctx.container.querySelector(".l3-panel")).toBeTruthy();
    expect(ctx.container.textContent).not.toContain("NOT YET IMPLEMENTED");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("mounts the real v2 core when ?level3=v2", () => {
    const ctx = setupDom();
    level03.start(ctx, "?level3=v2");
    expect(ctx.container.querySelector(".l3v2-panel")).toBeTruthy();
    expect(ctx.container.textContent).not.toContain("NOT YET IMPLEMENTED");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("falls back to the v1 core for unknown flag values", () => {
    const ctx = setupDom();
    level03.start(ctx, "?level3=banana");
    expect(ctx.container.querySelector(".l3-panel")).toBeTruthy();
  });

  it("dispatches to the selected version module when one is injected", () => {
    const ctx = setupDom();
    const v1 = fakeModule();
    const v2 = fakeModule();
    level03.start(ctx, "?level3=v2", { v1, v2 });
    expect(v2.start).toHaveBeenCalledWith(ctx);
    expect(v1.start).not.toHaveBeenCalled();
    expect(ctx.container.textContent).not.toContain("NOT YET IMPLEMENTED");
  });

  it("stop() calls the active module's stop and clears the container", () => {
    const ctx = setupDom();
    const v1 = fakeModule();
    level03.start(ctx, "?level3=v1", { v1, v2: null });
    level03.stop();
    expect(v1.stop).toHaveBeenCalled();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("stop() after a real v1 mount also clears the container", () => {
    const ctx = setupDom();
    level03.start(ctx, "");
    level03.stop();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("starting again stops the previously active version first", () => {
    const ctx = setupDom();
    const v1 = fakeModule();
    const v2 = fakeModule();
    level03.start(ctx, "?level3=v1", { v1, v2 });
    level03.start(ctx, "?level3=v2", { v1, v2 });
    expect(v1.stop).toHaveBeenCalled();
    expect(v2.start).toHaveBeenCalled();
  });
});
