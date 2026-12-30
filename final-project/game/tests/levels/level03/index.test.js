import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import level03 from "../../../js/levels/level03/index.js";

function setupDom(variant = null) {
  document.body.innerHTML = `<div id="container"></div><button id="complete"></button>`;
  return {
    container: document.getElementById("container"),
    complete: document.getElementById("complete"),
    variant,
  };
}

function fakeModule() {
  return { start: vi.fn(), stop: vi.fn() };
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
});

afterEach(() => {
  level03.stop(); // module-level mount state must not leak between tests
  vi.restoreAllMocks();
});

describe("level03 container: explicit 03A/03B dispatch", () => {
  it("mounts the real 03A GaN core by default", () => {
    const ctx = setupDom();
    level03.start(ctx);
    expect(ctx.container.querySelector(".l3-panel")).toBeTruthy();
    expect(ctx.container.querySelector(".l3v2-panel")).toBeNull();
    expect(ctx.container.textContent).toContain("03A");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("mounts the real 03B memristor core from ctx.variant", () => {
    const ctx = setupDom("03B");
    level03.start(ctx);
    expect(ctx.container.querySelector(".l3v2-panel")).toBeTruthy();
    expect(ctx.container.textContent).toContain("03B");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("falls back to 03A for unknown selections and ignores URL version flags", () => {
    const ctx = setupDom("?level3=v2");
    level03.start(ctx);
    expect(ctx.container.querySelector(".l3v2-panel")).toBeNull();
    expect(ctx.container.textContent).toContain("03A");
  });

  it("dispatches to the selected injected module", () => {
    const ctx = setupDom();
    const a = fakeModule();
    const b = fakeModule();
    level03.start(ctx, "03B", { "03A": a, "03B": b });
    expect(b.start).toHaveBeenCalledWith(ctx);
    expect(a.start).not.toHaveBeenCalled();
  });

  it("shows a canonical label when the selected module is missing", () => {
    const ctx = setupDom();
    level03.start(ctx, "03B", { "03A": fakeModule(), "03B": null });
    expect(ctx.container.textContent).toContain("LEVEL 03B");
    expect(ctx.container.textContent).toContain("MODULE NOT YET IMPLEMENTED");
    expect(ctx.complete.disabled).toBe(true);
  });

  it("stop() calls the active module's stop and clears the container", () => {
    const ctx = setupDom();
    const a = fakeModule();
    level03.start(ctx, "03A", { "03A": a, "03B": null });
    level03.stop();
    expect(a.stop).toHaveBeenCalled();
    expect(ctx.container.innerHTML).toBe("");
  });

  it("starting again stops the previously active variant first", () => {
    const ctx = setupDom();
    const a = fakeModule();
    const b = fakeModule();
    const variants = { "03A": a, "03B": b };
    level03.start(ctx, "03A", variants);
    level03.start(ctx, "03B", variants);
    expect(a.stop).toHaveBeenCalled();
    expect(b.start).toHaveBeenCalled();
  });
});
