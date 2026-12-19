/**
 * Student progress figures — pure, tested, no database.
 * Inputs are the student's own practice attempts and answered-question events.
 */
import type { TaskType } from "@/modules/practice/marking";

export type AttemptRow = { item_group_id: string; exam_part: string; skill: string; score: number; max_score: number; completed_at: string; duration_seconds?: number | null };
export type AnswerEvent = { task_type: TaskType | null; correct: number | null; total: number | null };

export type PartStat = { part: string; attempts: number; sets: number; bestPct: number | null; lastPct: number | null };
export type TypeStat = { task_type: TaskType; correct: number; total: number; pct: number };
export type Streak = { current: number; longest: number; activeLast7: number };

const pct = (s: number, m: number) => (m > 0 ? Math.round((100 * s) / m) : 0);

export function partStats(parts: readonly string[], attempts: AttemptRow[]): PartStat[] {
  return parts.map((part) => {
    const mine = attempts.filter((a) => a.exam_part === part).sort((a, b) => a.completed_at.localeCompare(b.completed_at));
    if (!mine.length) return { part, attempts: 0, sets: 0, bestPct: null, lastPct: null };
    const last = mine[mine.length - 1];
    return {
      part,
      attempts: mine.length,
      sets: new Set(mine.map((a) => a.item_group_id)).size,
      bestPct: Math.max(...mine.map((a) => pct(a.score, a.max_score))),
      lastPct: pct(last.score, last.max_score),
    };
  });
}

/** Accuracy by question type, weakest first; types with fewer than `minAnswers` answers are left out. */
export function typeStats(events: AnswerEvent[], minAnswers = 5): TypeStat[] {
  const acc = new Map<TaskType, { c: number; t: number }>();
  for (const e of events) {
    if (!e.task_type) continue;
    const a = acc.get(e.task_type) ?? { c: 0, t: 0 };
    a.c += e.correct ?? 0;
    a.t += e.total ?? 0;
    acc.set(e.task_type, a);
  }
  return [...acc.entries()]
    .filter(([, a]) => a.t >= minAnswers)
    .map(([task_type, a]) => ({ task_type, correct: a.c, total: a.t, pct: pct(a.c, a.t) }))
    .sort((x, y) => x.pct - y.pct || y.total - x.total);
}

/** Calendar day in Tashkent (UTC+5, no daylight saving) as YYYY-MM-DD. */
export const tashkentDay = (iso: string | number | Date) => new Date(new Date(iso).getTime() + 5 * 3600_000).toISOString().slice(0, 10);

const dayNumber = (d: string) => Math.round(Date.parse(`${d}T00:00:00Z`) / 86_400_000);

/** Days in a row with at least one completed set; the current streak survives until the end of the next day. */
export function streak(completedAt: string[], now: Date = new Date()): Streak {
  const days = [...new Set(completedAt.map(tashkentDay))].map(dayNumber).sort((a, b) => a - b);
  const today = dayNumber(tashkentDay(now));
  let longest = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  }
  let current = 0;
  const last = days[days.length - 1];
  if (last !== undefined && today - last <= 1) {
    current = 1;
    for (let i = days.length - 1; i > 0 && days[i] === days[i - 1] + 1; i--) current++;
  }
  return { current, longest, activeLast7: days.filter((d) => today - d < 7).length };
}

export type Member = { id: string; name: string; group: string };
export type ClassAttempt = { student_id: string; score: number; max_score: number; completed_at: string };
export type StudentSummary = Member & { lastActive: string | null; sets30: number; avgPct30: number | null; reason: "inactive" | "lowScore" | null };

/**
 * One line per student for the teacher's dashboard (last 30 days). A student needs attention when they
 * have not practised for 7+ days, or their average is under 50% — those come first, weakest first.
 */
export function studentSummaries(members: Member[], attempts: ClassAttempt[], now: Date = new Date()): StudentSummary[] {
  const t = now.getTime();
  const out = members.map((m) => {
    const mine = attempts.filter((a) => a.student_id === m.id);
    const last = mine.reduce<string | null>((x, a) => (!x || a.completed_at > x ? a.completed_at : x), null);
    const recent = mine.filter((a) => t - new Date(a.completed_at).getTime() <= 30 * 86_400_000);
    const s = recent.reduce((n, a) => n + a.score, 0);
    const mx = recent.reduce((n, a) => n + a.max_score, 0);
    const avgPct30 = mx > 0 ? Math.round((100 * s) / mx) : null;
    const inactive = !last || t - new Date(last).getTime() >= 7 * 86_400_000;
    return { ...m, lastActive: last, sets30: recent.length, avgPct30, reason: inactive ? ("inactive" as const) : avgPct30 !== null && avgPct30 < 50 ? ("lowScore" as const) : null };
  });
  const rank = (s: StudentSummary) => (s.reason === "lowScore" ? 0 : s.reason === "inactive" ? 1 : 2);
  return out.sort((a, b) => rank(a) - rank(b) || (a.avgPct30 ?? 101) - (b.avgPct30 ?? 101) || a.name.localeCompare(b.name));
}
