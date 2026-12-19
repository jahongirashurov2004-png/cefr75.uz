/**
 * Mock exam rules — pure and tested. The server stores MockState in exam_attempts.section_deadlines
 * and is the only judge of time: answers that arrive after a section's deadline (plus a short grace
 * for network delay) are refused, and a section whose time is up is finished automatically.
 */
import { markItem, type ItemKey, type TaskType } from "@/modules/practice/marking";
import { averageScore, convertRaw, levelFromAverage, type ConversionPoints, type EstimatedLevel } from "./scoring";

export type MockSkill = "listening" | "reading";
export const MOCK_SKILLS: readonly MockSkill[] = ["listening", "reading"];
/** Official section times (Stage 1 spec, A2): Listening 45 min (incl. 10 min transfer), Reading 60 min. */
export const SECTION_MINUTES: Record<MockSkill, number> = { listening: 45, reading: 60 };
export const PARTS: Record<MockSkill, readonly string[]> = { listening: ["L1", "L2", "L3", "L4", "L5", "L6"], reading: ["R1", "R2", "R3", "R4", "R5"] };
export const GRACE_MS = 30_000;

export type SectionState = { minutes: number; started_at: string | null; deadline: string | null; finished_at: string | null };
export type MockState = { order: MockSkill[]; timed: boolean; sections: Partial<Record<MockSkill, SectionState>> };

const iso = (d: Date) => d.toISOString();

function start(s: SectionState, timed: boolean, now: Date): SectionState {
  return { ...s, started_at: iso(now), deadline: timed ? iso(new Date(now.getTime() + s.minutes * 60_000)) : null };
}

/** Listening always comes before Reading, as in the real exam. */
export function newMockState(skills: MockSkill[], timed: boolean, now: Date = new Date()): MockState {
  const order = MOCK_SKILLS.filter((s) => skills.includes(s));
  if (!order.length) throw new Error("A mock needs at least one section");
  const sections: MockState["sections"] = {};
  order.forEach((s, i) => {
    const blank: SectionState = { minutes: SECTION_MINUTES[s], started_at: null, deadline: null, finished_at: null };
    sections[s] = i === 0 ? start(blank, timed, now) : blank;
  });
  return { order, timed, sections };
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
  if (next) sections[next] = start(sections[next]!, state.timed, now);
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

export type MockItem = { id: string; skill: MockSkill; part: string; task_type: TaskType; key: ItemKey | undefined };
export type Tally = { correct: number; total: number };
export type MockScore = {
  skills: Partial<Record<MockSkill, { raw: number; max: number; scaled: number }>>;
  average: number;
  level: EstimatedLevel;
  parts: Record<string, Tally>;
  types: Partial<Record<TaskType, Tally>>;
  perItem: Record<string, boolean>;
};

export function scoreMock(skills: MockSkill[], items: MockItem[], answers: Record<string, string | undefined>, tables: Record<MockSkill, ConversionPoints>): MockScore {
  const out: MockScore = { skills: {}, average: 0, level: "below_B1", parts: {}, types: {}, perItem: {} };
  for (const skill of MOCK_SKILLS.filter((s) => skills.includes(s))) {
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
