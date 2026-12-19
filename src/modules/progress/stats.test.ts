import { describe, expect, it } from "vitest";
import { partStats, streak, tashkentDay, typeStats, type AttemptRow } from "./stats";

const att = (part: string, set: string, score: number, max: number, at: string): AttemptRow => ({ item_group_id: set, exam_part: part, skill: "reading", score, max_score: max, completed_at: at });

describe("partStats", () => {
  it("best, last, sets and attempts per part", () => {
    const r = partStats(["R1", "R2"], [att("R1", "a", 3, 6, "2026-12-01T10:00:00Z"), att("R1", "a", 6, 6, "2026-12-02T10:00:00Z"), att("R1", "b", 2, 6, "2026-12-03T10:00:00Z")]);
    expect(r[0]).toEqual({ part: "R1", attempts: 3, sets: 2, bestPct: 100, lastPct: 33 });
    expect(r[1]).toEqual({ part: "R2", attempts: 0, sets: 0, bestPct: null, lastPct: null });
  });
});

describe("typeStats", () => {
  it("weakest first, ignoring types with too few answers", () => {
    const ev = [
      ...Array.from({ length: 6 }, (_, i) => ({ task_type: "tfni" as const, correct: i < 2 ? 1 : 0, total: 1 })),
      ...Array.from({ length: 5 }, () => ({ task_type: "mcq" as const, correct: 1, total: 1 })),
      { task_type: "gap_fill_open" as const, correct: 0, total: 1 },
    ];
    expect(typeStats(ev).map((t) => [t.task_type, t.pct])).toEqual([["tfni", 33], ["mcq", 100]]);
  });
});

describe("streak (Tashkent days)", () => {
  it("uses Tashkent time: 20:30 UTC is already the next day", () => expect(tashkentDay("2026-12-18T20:30:00Z")).toBe("2026-12-19"));
  it("counts consecutive days ending today or yesterday", () => {
    const now = new Date("2026-12-19T08:00:00Z");
    const s = streak(["2026-12-16T05:00:00Z", "2026-12-17T05:00:00Z", "2026-12-18T05:00:00Z", "2026-12-18T09:00:00Z", "2026-12-10T05:00:00Z"], now);
    expect(s).toEqual({ current: 3, longest: 3, activeLast7: 3 });
  });
  it("is broken after a full missed day", () => {
    expect(streak(["2026-12-16T05:00:00Z"], new Date("2026-12-19T08:00:00Z")).current).toBe(0);
  });
  it("is zero with no practice", () => expect(streak([])).toEqual({ current: 0, longest: 0, activeLast7: 0 }));
});

import { studentSummaries } from "./stats";
describe("studentSummaries", () => {
  const now = new Date("2026-12-19T08:00:00Z");
  const members = [
    { id: "a", name: "Aziz", group: "G" },
    { id: "b", name: "Bona", group: "G" },
    { id: "c", name: "Cora", group: "G" },
    { id: "d", name: "Dilya", group: "G" },
  ];
  const attempts = [
    { student_id: "a", score: 2, max_score: 6, completed_at: "2026-12-18T10:00:00Z" }, // 33%, active → low score
    { student_id: "b", score: 6, max_score: 6, completed_at: "2026-12-18T10:00:00Z" }, // fine
    { student_id: "c", score: 5, max_score: 6, completed_at: "2026-12-01T10:00:00Z" }, // inactive 18 days
  ];
  const r = studentSummaries(members, attempts, now);
  it("low scores first, then inactive (never-active included), then the rest", () => expect(r.map((x) => [x.id, x.reason])).toEqual([["a", "lowScore"], ["c", "inactive"], ["d", "inactive"], ["b", null]]));
  it("30-day average and last activity", () => {
    expect(r[0]).toMatchObject({ avgPct30: 33, sets30: 1, lastActive: "2026-12-18T10:00:00Z" });
    expect(r[2]).toMatchObject({ avgPct30: null, sets30: 0, lastActive: null });
  });
});
