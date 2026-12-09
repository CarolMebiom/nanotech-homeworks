import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const gameRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("index.html stylesheet references", () => {
  it("every stylesheet linked by index.html exists on disk", () => {
    const html = readFileSync(join(gameRoot, "index.html"), "utf8");
    const hrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map(
      (m) => m[1]
    );
    expect(hrefs.length).toBeGreaterThan(0);
    for (const href of hrefs) {
      expect(existsSync(join(gameRoot, href)), `missing stylesheet: ${href}`).toBe(true);
    }
  });
});
