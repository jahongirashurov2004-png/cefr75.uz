import { describe, expect, it } from "vitest";
import { gapSentence, isLearned, pickOptions, schedule } from "./srs";

const now = new Date("2026-12-19T10:00:00Z");
const fresh = { ease: 2.5, interval_days: 0, repetitions: 0 };

describe("spaced repetition", () => {
  it("a new word: Good → tomorrow, then 3 days, then interval × ease", () => {
    const a = schedule(fresh, "good", now);
    expect(a.interval_days).toBe(1);
    expect(a.due_at).toBe("2026-12-20T10:00:00.000Z");
    const b = schedule(a, "good", now);
    expect(b.interval_days).toBe(3);
    const c = schedule(b, "good", now);
    expect(c.interval_days).toBe(8); // 3 × 2.5 = 7.5 → 8
    expect(isLearned(c)).toBe(true);
  });
  it("Again: back in 10 minutes, starts over, and the word becomes 'harder'", () => {
    const r = schedule({ ease: 2.5, interval_days: 20, repetitions: 5 }, "again", now);
    expect(r).toEqual({ ease: 2.3, interval_days: 0, repetitions: 0, due_at: "2026-12-19T10:10:00.000Z" });
  });
  it("Easy jumps ahead; ease never falls below 1.3; intervals stop at a year", () => {
    expect(schedule(fresh, "easy", now).interval_days).toBe(4);
    let c = { ease: 1.35, interval_days: 5, repetitions: 3 };
    c = schedule(c, "hard", now);
    expect(c.ease).toBe(1.3);
    expect(schedule({ ease: 3, interval_days: 300, repetitions: 9 }, "good", now).interval_days).toBe(365);
  });
  it("multiple choice: the right answer plus different distractors, same order for the same seed", () => {
    const pool = ["a", "b", "c", "d", "e", "f"];
    const o1 = pickOptions("c", pool, 4, 42);
    expect(o1).toHaveLength(4);
    expect(o1).toContain("c");
    expect(new Set(o1).size).toBe(4);
    expect(pickOptions("c", pool, 4, 42)).toEqual(o1);
  });
  it("hides the word (and its endings) in the example sentence", () => {
    expect(gapSentence("She graduated from university last year.", "graduate")).toBe("She _____ from university last year.");
    expect(gapSentence("Many people commute by bus.", "commute")).toBe("Many people _____ by bus.");
    expect(gapSentence("We need to reduce our carbon footprint.", "carbon footprint")).toBe("We need to reduce our _____.");
    expect(gapSentence("Nothing here.", "graduate")).toBeNull();
  });
});
