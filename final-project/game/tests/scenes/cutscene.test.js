import { describe, expect, it, vi } from "vitest";
import { advanceMachine, createMachine, tickMachine } from "../../js/scenes/cutscene.js";

const LINES = [
  ["sys", "hello"],
  ["ai", "hi there"],
];

describe("cutscene state machine", () => {
  it("starts typing the first line", () => {
    const m = createMachine(LINES, vi.fn());
    expect(m.phase).toBe("typing");
    expect(m.index).toBe(0);
    expect(m.chars).toBe(0);
  });

  it("tick reveals one character at a time and finishes the line", () => {
    let m = createMachine(LINES, vi.fn());
    m = tickMachine(m);
    expect(m.chars).toBe(1);
    expect(m.phase).toBe("typing");
    m = tickMachine(tickMachine(tickMachine(tickMachine(m))));
    expect(m.chars).toBe(5);
    expect(m.phase).toBe("done");
  });

  it("click while typing reveals the whole line instantly", () => {
    let m = createMachine(LINES, vi.fn());
    m = tickMachine(m);
    m = advanceMachine(m);
    expect(m.phase).toBe("done");
    expect(m.chars).toBe(5);
  });

  it("click on a finished line advances to the next line", () => {
    let m = createMachine(LINES, vi.fn());
    m = advanceMachine(m); // reveal line 0
    m = advanceMachine(m); // advance to line 1
    expect(m.index).toBe(1);
    expect(m.phase).toBe("typing");
    expect(m.chars).toBe(0);
  });

  it("fires onDone exactly once when the last line is advanced past", () => {
    const onDone = vi.fn();
    let m = createMachine(LINES, onDone);
    m = advanceMachine(m); // reveal line 0
    m = advanceMachine(m); // -> line 1 typing
    m = advanceMachine(m); // reveal line 1
    m = advanceMachine(m); // -> finished, fires onDone
    expect(m.phase).toBe("finished");
    expect(onDone).toHaveBeenCalledTimes(1);
    m = advanceMachine(m); // extra clicks: no second call
    m = advanceMachine(m);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("tick does nothing once the line is done", () => {
    let m = createMachine(LINES, vi.fn());
    m = advanceMachine(m); // done
    const after = tickMachine(m);
    expect(after.phase).toBe("done");
    expect(after.chars).toBe(5);
  });
});
