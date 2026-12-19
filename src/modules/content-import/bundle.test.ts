import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { BUNDLED } from "./bundle";

describe("content bundle", () => {
  it("includes every grammar and vocabulary file (regenerate bundle.ts after adding one)", () => {
    expect(BUNDLED.grammar).toEqual(readdirSync("content/grammar").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.vocab).toEqual(readdirSync("content/vocab").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.writing).toEqual(readdirSync("content/writing").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.reading).toEqual(readdirSync("content/reading").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.listening).toEqual(readdirSync("content/listening").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.mocks).toEqual(readdirSync("content/mocks").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.speaking).toEqual(readdirSync("content/speaking").filter((f) => f.endsWith(".json")).sort());
  });
});

import { validateMock, type GroupFile, type MockFile } from "./mock-validate";
import { LISTENING_FILES, MOCKS_FILES, READING_FILES } from "./bundle";

describe("mock definitions", () => {
  const files = [...READING_FILES, ...LISTENING_FILES] as unknown as GroupFile[];
  it.each((MOCKS_FILES as unknown as MockFile[]).map((m) => [m.slug, m] as const))("%s points at bundled mock-only sets", (_s, m) => {
    expect(validateMock(m, files)).toEqual([]);
  });
  it("rejects practice sets, wrong parts and incomplete sections", () => {
    const f: GroupFile[] = [{ groups: [{ slug: "p", exam_part: "R1" }] }, { purpose: "mock", groups: [{ slug: "m", exam_part: "R2" }] }];
    const problems = validateMock({ slug: "x", title: "X", parts: { R1: "p", R3: "m" } }, f);
    expect(problems.some((p) => p.includes("practice set"))).toBe(true);
    expect(problems.some((p) => p.includes("is a R2 set"))).toBe(true);
    expect(problems.some((p) => p.includes("every part"))).toBe(true);
  });
  it("mock and practice slugs never collide across reading files", () => {
    const slugs = files.flatMap((f) => f.groups.map((g) => g.slug));
    expect(new Set(slugs).size).toBe(slugs.length);
  });
});
