/**
 * Mock exam rules — pure and tested. The server stores MockState in exam_attempts.section_deadlines
 * and is the only judge of time: answers that arrive after a section's deadline (plus a short grace
 * for network delay) are refused, and a section whose time is up is finished automatically.
 */
import { markItem, type ItemKey, type TaskType } from "@/modules/practice/marking";
import { averageScore, convertRaw, levelFromAverage, type ConversionPoints, type EstimatedLevel } from "./scoring";

export type MockSkill = "listening" | "reading" | "writing" | "speaking";
/** Official order: the written day (Listening, Reading, Writing), then Speaking. */
export const MOCK_SKILLS: readonly MockSkill[] = ["listening", "reading", "writing", "speaking"];
export type ObjectiveSkill = "listening" | "reading";
export type MarkedSkill = "writing" | "speaking";
export const OBJECTIVE: readonly ObjectiveSkill[] = ["listening", "reading"];
export const MARKED: readonly MarkedSkill[] = ["writing", "speaking"];
export const isObjective = (s: MockSkill): s is ObjectiveSkill => s === "listening" || s === "reading";
/**
 * Section times (Stage 1 spec, A2): Listening 45 min (incl. 10 min transfer), Reading 60, Writing 60.
 * Speaking is timed question by question (~15 min); its 30-minute limit only closes an abandoned section.
 */
export const SECTION_MINUTES: Record<MockSkill, number> = { listening: 45, reading: 60, writing: 60, speaking: 30 };
/** Composition keys: one item group per Listening/Reading part, one set for Writing ("W") and Speaking ("S"). */
export const PARTS: Record<MockSkill, readonly string[]> = {
  listening: ["L1", "L2", "L3", "L4", "L5", "L6"],
  reading: ["R1", "R2", "R3", "R4", "R5"],
  writing: ["W"],
  speaking: ["S"],
};
/** Speaking needs a microphone check, and in the real exam it is a separate day: its clock starts on request. */
export const STARTS_ON_REQUEST: readonly MockSkill[] = ["speaking"];
export const GRACE_MS = 30_000;

export type SectionState = { minutes: number; started_at: string | null; deadline: string | null; finished_at: string | null };
export type MockState = { order: MockSkill[]; timed: boolean; sections: Partial<Record<MockSkill, SectionState>> };

const iso = (d: Date) => d.toISOString();

function start(s: SectionState, timed: boolean, now: Date): SectionState {
  return { ...s, started_at: iso(now), deadline: timed ? iso(new Date(now.getTime() + s.minutes * 60_000)) : null };
}

/** Sections run in the official order. Speaking always has its timers (they are part of the task). */
export function newMockState(skills: MockSkill[], timed: boolean, now: Date = new Date()): MockState {
  const order = MOCK_SKILLS.filter((s) => skills.includes(s));
  if (!order.length) throw new Error("A mock needs at least one section");
  const sections: MockState["sections"] = {};
  order.forEach((s, i) => {
    const blank: SectionState = { minutes: SECTION_MINUTES[s], started_at: null, deadline: null, finished_at: null };
    sections[s] = i === 0 && !STARTS_ON_REQUEST.includes(s) ? start(blank, timed, now) : blank;
  });
  return { order, timed, sections };
}

/** A section waiting for the student to press Start (Speaking). */
export function isWaiting(state: MockState, skill: MockSkill): boolean {
  const sec = state.sections[skill];
  return currentSection(state) === skill && !!sec && !sec.started_at;
}

/** Start a waiting section's clock. Speaking is always timed, also in practice mode. */
export function startSection(state: MockState, skill: MockSkill, now: Date = new Date()): MockState {
  if (!isWaiting(state, skill)) return state;
  return { ...state, sections: { ...state.sections, [skill]: start(state.sections[skill]!, state.timed || skill === "speaking", now) } };
}

export function currentSection(state: MockState): MockSkill | null {
  return state.order.find((s) => !state.sections[s]?.finished_at) ?? null;
}

/** Time is up (with grace) for a running section. */
export function isOver(section: SectionState | undefined, now: Date = new Date(), grace = GRACE_MS): boolean {
  return !!section?.deadline && now.getTime() > new Date(section.deadline).getTime() + grace;
}

/** Finish the current section and start the next one's clock. Finishing twice changes nothing. */
export function finishSection(state: MockState, skill: MockSkill, now: Date = new Date()): MockState {
  const sec = state.sections[skill];
  if (!sec || sec.finished_at || currentSection(state) !== skill) return state;
  const sections = { ...state.sections, [skill]: { ...sec, finished_at: iso(now) } };
  const next = state.order.find((s) => !sections[s]?.finished_at);
  if (next && !STARTS_ON_REQUEST.includes(next)) sections[next] = start(sections[next]!, state.timed, now);
  return { ...state, sections };
}

/** Finish every section whose time is up (e.g. the student closed the page). Returns the new state. */
export function expireOverdue(state: MockState, now: Date = new Date()): MockState {
  let s = state;
  for (let cur = currentSection(s); cur && isOver(s.sections[cur], now); cur = currentSection(s)) {
    // the section ended at its deadline, so the next section's clock starts from there
    s = finishSection(s, cur, new Date(new Date(s.sections[cur]!.deadline!).getTime()));
  }
  return s;
}

export type MockItem = { id: string; skill: ObjectiveSkill; part: string; task_type: TaskType; key: ItemKey | undefined };
export type Tally = { correct: number; total: number };
export type MockScore = {
  skills: Partial<Record<ObjectiveSkill, { raw: number; max: number; scaled: number }>>;
  average: number;
  level: EstimatedLevel;
  parts: Record<string, Tally>;
  types: Partial<Record<TaskType, Tally>>;
  perItem: Record<string, boolean>;
};

export function scoreMock(skills: ObjectiveSkill[], items: MockItem[], answers: Record<string, string | undefined>, tables: Record<ObjectiveSkill, ConversionPoints>): MockScore {
  const out: MockScore = { skills: {}, average: 0, level: "below_B1", parts: {}, types: {}, perItem: {} };
  for (const skill of OBJECTIVE.filter((s) => skills.includes(s))) {
    const mine = items.filter((i) => i.skill === skill);
    let raw = 0;
    for (const i of mine) {
      const ok = !!i.key && markItem(i.task_type, answers[i.id], i.key).correct;
      out.perItem[i.id] = ok;
      if (ok) raw++;
      const p = (out.parts[i.part] ??= { correct: 0, total: 0 });
      p.total++;
      if (ok) p.correct++;
      const t = (out.types[i.task_type] ??= { correct: 0, total: 0 });
      t.total++;
      if (ok) t.correct++;
    }
    out.skills[skill] = { raw, max: mine.length, scaled: convertRaw(raw, tables[skill]) };
  }
  out.average = averageScore(Object.values(out.skills).map((s) => s!.scaled));
  out.level = levelFromAverage(out.average);
  return out;
}

// ---------------------------------------------------------------------------------------------
// Writing and Speaking: holistic marks per task/part (Stage 1 spec, A5, A6 and A9)
// ---------------------------------------------------------------------------------------------

/** Writing 1.1 and 1.2: 0–5, Part 2: 0–6 (raw 0–16). Speaking 1.1, 1.2, 2: 0–5, Part 3: 0–6 (raw 0–21). */
export const MAX_MARK: Record<MarkedSkill, Record<string, number>> = {
  writing: { "1.1": 5, "1.2": 5, "2": 6 },
  speaking: { "1.1": 5, "1.2": 5, "2": 5, "3": 6 },
};

/** A mark is valid between 0 and the task's maximum, in half-point steps (the official writing totals use halves). */
export function validMark(mark: unknown, max: number): mark is number {
  return typeof mark === "number" && Number.isFinite(mark) && mark >= 0 && mark <= max && Number.isInteger(mark * 2);
}

/** Raw total → 0–75. Returns null until every task or part has a mark. */
export function scoreMarked(marks: Record<string, number | undefined>, parts: readonly string[], table: ConversionPoints): { raw: number; scaled: number } | null {
  if (!parts.length || parts.some((p) => marks[p] === undefined)) return null;
  const raw = parts.reduce((n, p) => n + marks[p]!, 0);
  return { raw, scaled: convertRaw(raw, table) };
}

/**
 * Overall result: the average of the skills taken. While a taken skill still waits for a mark,
 * there is no average and no level yet, so a partial result is never shown as the final level.
 */
export function overall(scores: Partial<Record<MockSkill, number | null>>, taken: readonly MockSkill[]): { average: number | null; level: EstimatedLevel | null; pending: MockSkill[] } {
  const pending = taken.filter((s) => scores[s] === null || scores[s] === undefined);
  if (pending.length) return { average: null, level: null, pending };
  const average = averageScore(taken.map((s) => scores[s]!));
  return { average, level: levelFromAverage(average), pending };
}

export const countWords = (text: string) => (text.trim().match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? []).length;
