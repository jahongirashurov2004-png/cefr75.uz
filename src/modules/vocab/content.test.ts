import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { gapSentence } from "./srs";

type W = { word: string; pos: string; ipa: string; level: string; uz: string; ru: string; def: string; ex: string; col: string[] };
const dir = join(process.cwd(), "content/vocab");
const files = readdirSync(dir).filter((f) => f.endsWith(".json"));
const all: (W & { topic: string })[] = [];

describe("vocabulary content", () => {
  for (const f of files) {
    const { topic, words } = JSON.parse(readFileSync(join(dir, f), "utf8")) as { topic: string; words: W[] };
    all.push(...words.map((w) => ({ ...w, topic })));
    it(`${f}: every word is complete and its example works in the gap fill`, () => {
      expect(topic).toMatch(/^[a-z0-9_-]+$/);
      expect(words.length).toBeGreaterThanOrEqual(12);
      const problems = words.flatMap((w) => {
        const p: string[] = [];
        if (!w.word || !w.pos || !w.ipa?.startsWith("/") || !w.uz || !w.ru || !w.def || !w.ex) p.push(`${w.word}: missing field`);
        if (!["A2", "B1", "B2", "C1"].includes(w.level)) p.push(`${w.word}: level`);
        if (!gapSentence(w.ex, w.word)) p.push(`${w.word}: example does not contain the word`);
        return p;
      });
      expect(problems).toEqual([]);
    });
  }
  it("no word appears twice", () => {
    const seen = all.map((w) => w.word.toLowerCase());
    expect(seen.filter((w, i) => seen.indexOf(w) !== i)).toEqual([]);
  });
});
