import { describe, expect, it } from "vitest";
import { readdirSync } from "node:fs";
import { BUNDLED } from "./bundle";

describe("content bundle", () => {
  it("includes every grammar and vocabulary file (regenerate bundle.ts after adding one)", () => {
    expect(BUNDLED.grammar).toEqual(readdirSync("content/grammar").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.vocab).toEqual(readdirSync("content/vocab").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.writing).toEqual(readdirSync("content/writing").filter((f) => f.endsWith(".json")).sort());
    expect(BUNDLED.speaking).toEqual(readdirSync("content/speaking").filter((f) => f.endsWith(".json")).sort());
  });
});
