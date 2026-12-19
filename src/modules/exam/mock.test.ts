import { describe, expect, it } from "vitest";
import { conversionV1 } from "./scoring";
import { countWords, isWaiting, MAX_MARK, overall, scoreMarked, startSection, validMark } from "./mock";
import { currentSection, expireOverdue, finishSection, isOver, newMockState, scoreMock, type MockItem } from "./mock";

const t0 = new Date("2026-12-19T09:00:00Z");
const plus = (min: number) => new Date(t0.getTime() + min * 60_000);

describe("sections and server deadlines", () => {
  it("Listening first, 45 minutes; Reading's clock starts when Listening ends", () => {
    let s = newMockState(["reading", "listening"], true, t0);
    expect(s.order).toEqual(["listening", "reading"]);
    expect(s.sections.listening!.deadline).toBe(plus(45).toISOString());
    expect(s.sections.reading!.started_at).toBeNull();
    s = finishSection(s, "listening", plus(40));
    expect(currentSection(s)).toBe("reading");
    expect(s.sections.reading!.deadline).toBe(plus(100).toISOString());
  });
  it("refuses only after the deadline plus 30 s grace", () => {
    const s = newMockState(["reading"], true, t0);
    expect(isOver(s.sections.reading, plus(60))).toBe(false);
    expect(isOver(s.sections.reading, new Date(plus(60).getTime() + 31_000))).toBe(true);
  });
  it("finishing the wrong or a finished section changes nothing", () => {
    const s = newMockState(["listening", "reading"], true, t0);
    expect(finishSection(s, "reading", plus(1))).toBe(s);
    const f = finishSection(s, "listening", plus(1));
    expect(finishSection(f, "listening", plus(2))).toBe(f);
  });
  it("expires overdue sections in a row (closed tab), each ending at its deadline", () => {
    const s = expireOverdue(newMockState(["listening", "reading"], true, t0), plus(200));
    expect(currentSection(s)).toBeNull();
    expect(s.sections.listening!.finished_at).toBe(plus(45).toISOString());
    expect(s.sections.reading!.finished_at).toBe(plus(105).toISOString());
  });
  it("practice mode has no deadlines", () => {
    const s = newMockState(["listening"], false, t0);
    expect(s.sections.listening!.deadline).toBeNull();
    expect(isOver(s.sections.listening, plus(9999))).toBe(false);
  });
});

/** 35 Listening + 35 Reading items in the official structure, keyed with the answer "A" / "word". */
function fullMock(): MockItem[] {
  const items: MockItem[] = [];
  const parts: [string, "listening" | "reading", number, "mcq" | "gap_fill_open"][] = [
    ["L1", "listening", 8, "mcq"], ["L2", "listening", 6, "gap_fill_open"], ["L3", "listening", 4, "mcq"], ["L4", "listening", 5, "mcq"], ["L5", "listening", 6, "mcq"], ["L6", "listening", 6, "gap_fill_open"],
    ["R1", "reading", 6, "gap_fill_open"], ["R2", "reading", 8, "mcq"], ["R3", "reading", 6, "mcq"], ["R4", "reading", 9, "mcq"], ["R5", "reading", 6, "gap_fill_open"],
  ];
  for (const [part, skill, n, type] of parts)
    for (let i = 0; i < n; i++)
      items.push({ id: `${part}-${i}`, skill, part, task_type: type, key: type === "mcq" ? { correct_option: "A", accepted_answers: [], word_limit_rule: null } : { correct_option: null, accepted_answers: ["seven", "7"], word_limit_rule: "ONE WORD and/or A NUMBER" } });
  return items;
}
const answerFirst = (items: MockItem[], n: number) => Object.fromEntries(items.slice(0, n).map((i) => [i.id, i.task_type === "mcq" ? "A" : "7"]));

describe("scoreMock (raw → 0–75 → level, spec A7/A9)", () => {
  const items = fullMock();
  const L = items.filter((i) => i.skill === "listening");
  const R = items.filter((i) => i.skill === "reading");

  it("all correct → 75 + 75 → C1", () => {
    const s = scoreMock(["listening", "reading"], items, { ...answerFirst(L, 35), ...answerFirst(R, 35) }, conversionV1);
    expect(s.skills.listening).toEqual({ raw: 35, max: 35, scaled: 75 });
    expect(s.average).toBe(75);
    expect(s.level).toBe("C1");
  });
  it("18 + 18 correct → 51 + 51 → B2 (UZBMB guide threshold)", () => {
    const s = scoreMock(["listening", "reading"], items, { ...answerFirst(L, 18), ...answerFirst(R, 18) }, conversionV1);
    expect([s.skills.listening!.scaled, s.skills.reading!.scaled, s.level]).toEqual([51, 51, "B2"]);
  });
  it("10 Listening + 28 Reading → 38 and 65 → average 51.5 → B2", () => {
    const s = scoreMock(["listening", "reading"], items, { ...answerFirst(L, 10), ...answerFirst(R, 28) }, conversionV1);
    expect(s.average).toBe(51.5);
    expect(s.level).toBe("B2");
  });
  it("one section only, nothing answered → 0, below B1", () => {
    const s = scoreMock(["reading"], items, {}, conversionV1);
    expect(s.skills.listening).toBeUndefined();
    expect(s.skills.reading).toEqual({ raw: 0, max: 35, scaled: 0 });
    expect(s.level).toBe("below_B1");
  });
  it("breaks results down by part and question type", () => {
    const s = scoreMock(["listening"], items, answerFirst(L, 8), conversionV1);
    expect(s.parts.L1).toEqual({ correct: 8, total: 8 });
    expect(s.parts.L2).toEqual({ correct: 0, total: 6 });
    expect(s.types.gap_fill_open).toEqual({ correct: 0, total: 12 });
  });
  it("accepts the official alternative answers (\"seven / 7\")", () => {
    const gap = L.find((i) => i.task_type === "gap_fill_open")!;
    expect(scoreMock(["listening"], [gap], { [gap.id]: "Seven" }, conversionV1).perItem[gap.id]).toBe(true);
  });
});


describe("writing and speaking sections", () => {
  const t0 = new Date("2026-12-19T09:00:00Z");
  it("runs in the official order and Speaking waits for the student to press Start", () => {
    const s = newMockState(["speaking", "writing", "listening", "reading"], true, t0);
    expect(s.order).toEqual(["listening", "reading", "writing", "speaking"]);
    let st = finishSection(s, "listening", new Date("2026-12-19T09:40:00Z"));
    st = finishSection(st, "reading", new Date("2026-12-19T10:30:00Z"));
    expect(st.sections.writing!.deadline).toBe("2026-12-19T11:30:00.000Z"); // 60 minutes
    st = finishSection(st, "writing", new Date("2026-12-19T11:20:00Z"));
    expect(currentSection(st)).toBe("speaking");
    expect(isWaiting(st, "speaking")).toBe(true);
    expect(expireOverdue(st, new Date("2026-12-25T00:00:00Z"))).toBe(st); // a waiting section never expires
    const go = startSection(st, "speaking", new Date("2026-12-20T15:00:00Z"));
    expect(go.sections.speaking!.deadline).toBe("2026-12-20T15:30:00.000Z");
    expect(startSection(go, "speaking")).toBe(go); // starting twice changes nothing
  });
  it("a Speaking-only mock waits at the start too, and is timed even in practice mode", () => {
    const s = newMockState(["speaking"], false, t0);
    expect(isWaiting(s, "speaking")).toBe(true);
    expect(startSection(s, "speaking", t0).sections.speaking!.deadline).not.toBeNull();
  });
  it("marks: 0 to the task maximum, in half points", () => {
    expect(validMark(4.5, 5)).toBe(true);
    expect(validMark(6, 5)).toBe(false);
    expect(validMark(4.3, 5)).toBe(false);
    expect(validMark(-1, 5)).toBe(false);
    expect(validMark("5", 5)).toBe(false);
  });
  it("Writing totals use the official anchors: 4+2+2 = 8 → 47 and 5+3+4 = 12 → 61", () => {
    const parts = Object.keys(MAX_MARK.writing);
    expect(scoreMarked({ "1.1": 4, "1.2": 2, "2": 2 }, parts, conversionV1.writing)).toEqual({ raw: 8, scaled: 47 });
    expect(scoreMarked({ "1.1": 5, "1.2": 3, "2": 4 }, parts, conversionV1.writing)).toEqual({ raw: 12, scaled: 61 });
    expect(scoreMarked({ "1.1": 5, "1.2": 5, "2": 6 }, parts, conversionV1.writing)).toEqual({ raw: 16, scaled: 75 });
    expect(scoreMarked({ "1.1": 5, "1.2": 3 }, parts, conversionV1.writing)).toBeNull(); // not finished
  });
  it("Speaking: full marks 21 → 75", () => {
    expect(scoreMarked({ "1.1": 5, "1.2": 5, "2": 5, "3": 6 }, Object.keys(MAX_MARK.speaking), conversionV1.speaking)?.scaled).toBe(75);
  });
  it("no overall level while a taken skill waits for its mark", () => {
    expect(overall({ listening: 51, reading: 61, writing: null }, ["listening", "reading", "writing"])).toEqual({ average: null, level: null, pending: ["writing"] });
    expect(overall({ listening: 51, reading: 61, writing: 47, speaking: 61 }, ["listening", "reading", "writing", "speaking"])).toEqual({ average: 55, level: "B2", pending: [] });
  });
  it("counts words like a teacher would", () => {
    expect(countWords("Hi Sam! I’m sorry — the club’s closed until 5 May.")).toBe(10); // the dash is not a word
    expect(countWords("   ")).toBe(0);
  });
});
