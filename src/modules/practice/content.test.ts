import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { markItem, normalizeAnswer } from "./marking";
import { PART_FORMATS, type ContentGroup } from "./content-format";
import { validateSet } from "@/modules/studio/validate";

const root = path.resolve(__dirname, "../../../content");
const files = ["reading", "listening"].flatMap((dir) => {
  try {
    return readdirSync(path.join(root, dir)).filter((f) => f.endsWith(".json")).map((f) => path.join(root, dir, f));
  } catch {
    return [];
  }
});
const groups: ContentGroup[] = files.flatMap((f) => JSON.parse(readFileSync(f, "utf8")).groups);

describe("content files", () => {
  it("exist", () => expect(groups.length).toBeGreaterThan(0));
  it("have unique slugs", () => {
    const slugs = groups.map((g) => g.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});

describe.each(groups.map((g) => [g.slug, g] as const))("%s", (_slug, g) => {
  const fmt = PART_FORMATS[g.exam_part];

  it("uses a known official part", () => expect(fmt).toBeDefined());

  it("passes the studio validator (same rules as Publish)", () => expect(validateSet(g)).toEqual([]));

  it("has exactly the official question numbers", () => {
    const nums = g.items.map((i) => i.number);
    const expected = Array.from({ length: fmt.last - fmt.first + 1 }, (_, k) => fmt.first + k);
    expect(nums).toEqual(expected);
  });

  it("uses the official task type and option count for every question", () => {
    for (const item of g.items) {
      const t = fmt.types.find((x) => item.number >= x.from && item.number <= x.to)!;
      expect(item.task_type, `Q${item.number}`).toBe(t.type);
      if (t.options) expect(item.options?.length, `Q${item.number} options`).toBe(t.options);
    }
  });

  it("has the official number of shared options (including extras)", () => {
    if (fmt.sharedOptions) expect(g.stimulus.options?.length).toBe(fmt.sharedOptions);
  });

  it("has a key that the marking engine accepts, for every question", () => {
    for (const item of g.items) {
      const key = { correct_option: item.correct ?? null, accepted_answers: item.accepted ?? [], word_limit_rule: item.rule ?? null };
      const answer = item.task_type === "gap_fill_open" ? item.accepted?.[0] : item.correct;
      expect(answer, `Q${item.number} has an answer`).toBeTruthy();
      expect(markItem(item.task_type, answer, key).correct, `Q${item.number} key self-check`).toBe(true);
      if (item.task_type === "gap_fill_open") expect(item.rule, `Q${item.number} word-limit rule`).toBe(fmt.rule);
    }
  });

  it("uses each matching option at most once", () => {
    const matched = g.items.filter((i) => i.task_type === "matching_with_extras" || i.task_type === "map_labelling").map((i) => i.correct);
    expect(new Set(matched).size).toBe(matched.length);
  });

  it("has explanations in Uzbek, Russian and English", () => {
    for (const item of g.items) {
      expect(item.explanation?.uz, `Q${item.number} uz`).toBeTruthy();
      expect(item.explanation?.ru, `Q${item.number} ru`).toBeTruthy();
      expect(item.explanation?.en, `Q${item.number} en`).toBeTruthy();
    }
  });

  if (fmt.wordMustAppearInText) {
    it("R1 rule: every answer word appears elsewhere in the text", () => {
      const textWithoutGaps = normalizeAnswer(g.stimulus.passage ?? "").replace(/\(\d+\)\s*_+/g, " ");
      for (const item of g.items) {
        const word = normalizeAnswer(item.accepted![0]);
        expect(new RegExp(`\\b${word}\\b`).test(textWithoutGaps), `Q${item.number} "${word}"`).toBe(true);
      }
    });
  }
});
