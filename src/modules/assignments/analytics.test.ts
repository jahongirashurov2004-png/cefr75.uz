import { describe, expect, it } from "vitest";
import { questionResults, studentResults, type Attempt, type ReportItem } from "./analytics";

const items: ReportItem[] = [
  { id: "i1", number: 15, task_type: "matching_with_extras", stem: "Paragraph I", options: null },
  { id: "i2", number: 1, task_type: "gap_fill_open", stem: null, options: null },
];
const keys = {
  i1: { correct_option: "C", accepted_answers: [], word_limit_rule: null },
  i2: { correct_option: null, accepted_answers: ["seven", "7"], word_limit_rule: "ONE WORD and/or A NUMBER" },
};
const at = (student_id: string, completed_at: string, answers: Record<string, string>, score: number): Attempt => ({ student_id, answers, score, max_score: 2, completed_at });

describe("studentResults", () => {
  const attempts = [
    at("s1", "2026-12-01T10:00:00Z", { i1: "F" }, 0), // before the assignment: ignored
    at("s1", "2026-12-05T10:00:00Z", { i1: "F", i2: "7" }, 1),
    at("s1", "2026-12-06T10:00:00Z", { i1: "C", i2: "7" }, 2),
    at("s2", "2026-12-09T10:00:00Z", { i1: "C", i2: "Seven" }, 2),
  ];
  const r = studentResults(["s1", "s2", "s3"], attempts, "2026-12-04T00:00:00Z", "2026-12-08T18:59:00Z");
  it("uses only attempts after the assignment was given", () => expect(r[0].attempts).toBe(2));
  it("first try and best score", () => {
    expect(r[0].first?.score).toBe(1);
    expect(r[0].best).toBe(2);
  });
  it("flags a first completion after the deadline as late", () => {
    expect(r[0].late).toBe(false);
    expect(r[1].late).toBe(true);
  });
  it("not started", () => expect(r[2]).toEqual({ student_id: "s3", attempts: 0, first: null, best: null, late: false }));
});

describe("questionResults", () => {
  it("counts correct answers and the most common wrong answer", () => {
    const first = [
      at("a", "x", { i1: "F", i2: "7" }, 1),
      at("b", "x", { i1: "F", i2: "seven" }, 1),
      at("c", "x", { i1: "C", i2: "SIX " }, 1),
      at("d", "x", { i1: "", i2: "six" }, 0),
    ];
    const [q15, q1] = questionResults(items, keys, first);
    expect(q15).toMatchObject({ number: 15, correct: 1, total: 4, topWrong: { answer: "F", count: 2 } });
    expect(q1).toMatchObject({ number: 1, correct: 2, total: 4, topWrong: { answer: "six", count: 2 } });
  });
});
