import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));

describe("smoke test", () => {
  it("proves Vitest runs", () => {
    expect(1 + 1).toBe(2);
  });

  it("finds the placeholder index.html", () => {
    const html = readFileSync(join(here, "..", "index.html"), "utf8");
    expect(html.toLowerCase()).toContain("<!doctype html>");
  });
});
