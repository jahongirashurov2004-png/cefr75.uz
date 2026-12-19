import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { validateTopic, type GrammarTopicFile } from "./validate";

const dir = join(process.cwd(), "content/grammar");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));

describe("grammar content", () => {
  it("has topic files", () => expect(files.length).toBeGreaterThan(0));
  for (const f of files) {
    it(`${f} is complete and every question works`, () => {
      const t = JSON.parse(readFileSync(join(dir, f), "utf8")) as GrammarTopicFile;
      expect(validateTopic(t)).toEqual([]);
    });
  }
  it("slugs are unique", () => {
    const slugs = files.map((f) => (JSON.parse(readFileSync(join(dir, f), "utf8")) as GrammarTopicFile).slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
