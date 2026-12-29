import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const html = readFileSync(join(here, "..", "..", "index.html"), "utf8");

describe("credits", () => {
  it("credits Team Professor Layton and Group 10 without the placeholder", () => {
    expect(html).toContain("Built by Team Professor Layton");
    expect(html).toContain("Physics direction, story and QA: Group 10");
    expect(html).not.toContain("add your names here");
    expect(html).not.toContain("Team Carolina and friends");
  });
});
