import { describe, expect, it } from "vitest";
import { expandAccepted, markItem, normalizeAnswer, scoreAll, withinWordLimit } from "./marking";

const gap = (accepted: string[], rule: string | null = "ONE WORD and/or A NUMBER") => ({
  correct_option: null,
  accepted_answers: accepted,
  word_limit_rule: rule,
});
const opt = (letter: string) => ({ correct_option: letter, accepted_answers: [], word_limit_rule: null });

describe("normalizeAnswer", () => {
  it("ignores case, spaces, curly quotes and surrounding punctuation", () => {
    expect(normalizeAnswer("  Café. ")).toBe("café");
    expect(normalizeAnswer("O’CLOCK")).toBe("o'clock");
    expect(normalizeAnswer("well   known")).toBe("well known");
  });
});

describe("official answer key alternatives (UZBMB sample, Listening 11 and 14)", () => {
  it("accepts SEVEN / 7", () => {
    const key = gap(["SEVEN / 7"]);
    expect(markItem("gap_fill_open", "seven", key).correct).toBe(true);
    expect(markItem("gap_fill_open", "7", key).correct).toBe(true);
    expect(markItem("gap_fill_open", "eight", key).correct).toBe(false);
  });
  it("accepts 1 O'CLOCK / ONE / 1", () => {
    const key = gap(["1 O'CLOCK / ONE / 1"]);
    for (const a of ["1 o'clock", "1 o’clock", "one", "1", "ONE"]) {
      expect(markItem("gap_fill_open", a, key).correct, a).toBe(true);
    }
  });
  it("expands slash-separated keys", () => {
    expect(expandAccepted(["CAFÉ", "cafe"])).toEqual(["café", "cafe"]);
  });
});

describe("word-limit rules", () => {
  it("ONE WORD", () => {
    expect(withinWordLimit("architecture", "ONE WORD")).toBe(true);
    expect(withinWordLimit("modern architecture", "ONE WORD")).toBe(false);
  });
  it("ONE WORD and/or A NUMBER", () => {
    expect(withinWordLimit("7", "ONE WORD and/or A NUMBER")).toBe(true);
    expect(withinWordLimit("1 o'clock", "ONE WORD and/or A NUMBER")).toBe(true);
    expect(withinWordLimit("two words", "ONE WORD and/or A NUMBER")).toBe(false);
  });
  it("NO MORE THAN TWO WORDS", () => {
    expect(withinWordLimit("health centre", "NO MORE THAN TWO WORDS")).toBe(true);
    expect(withinWordLimit("the health centre", "NO MORE THAN TWO WORDS")).toBe(false);
  });
  it("an over-long answer is marked wrong even if it contains the key", () => {
    const r = markItem("gap_fill_open", "modern architecture", gap(["architecture"], "ONE WORD"));
    expect(r).toEqual({ correct: false, reason: "word_limit" });
  });
});

describe("option-based types", () => {
  it("compares letters case-insensitively", () => {
    expect(markItem("mcq", "b", opt("B")).correct).toBe(true);
    expect(markItem("matching_with_extras", "G", opt("G")).correct).toBe(true);
    expect(markItem("map_labelling", "A", opt("H")).correct).toBe(false);
    expect(markItem("tfni", "C", opt("C")).correct).toBe(true);
    expect(markItem("choose_reply", "", opt("A"))).toEqual({ correct: false, reason: "empty" });
  });
});

describe("scoreAll", () => {
  it("adds up a part", () => {
    const items = [
      { id: "1", task_type: "gap_fill_open" as const },
      { id: "2", task_type: "mcq" as const },
      { id: "3", task_type: "tfni" as const },
    ];
    const keys = { "1": gap(["astronomers"], "ONE WORD"), "2": opt("D"), "3": opt("B") };
    const { score, max, results } = scoreAll(items, { "1": "Astronomers", "2": "D", "3": "A" }, keys);
    expect(score).toBe(2);
    expect(max).toBe(3);
    expect(results["3"].correct).toBe(false);
  });
});
