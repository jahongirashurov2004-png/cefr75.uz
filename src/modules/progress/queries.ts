import "server-only";
import { createClient } from "@/lib/supabase/server";
import { partStats, streak, typeStats, type AnswerEvent, type AttemptRow, type PartStat, type Streak, type TypeStat } from "./stats";

export const ALL_PARTS = ["R1", "R2", "R3", "R4", "R5", "L1", "L2", "L3", "L4", "L5", "L6"] as const;

export type StudentProgress = {
  parts: PartStat[];
  types: TypeStat[];
  streak: Streak;
  totals: { sets: number; questions: number; minutes: number };
};

/** Progress for one student. Row-Level Security: the student themself, their teachers, or an admin. */
export async function getStudentProgress(studentId: string): Promise<StudentProgress> {
  const supabase = await createClient();
  const [{ data: attempts }, { data: answers }, { data: completed }, { data: otherDays }] = await Promise.all([
    supabase
      .from("exercise_attempts")
      .select("item_group_id, score, max_score, completed_at, group:item_groups(exam_part, skill)")
      .eq("student_id", studentId)
      .not("completed_at", "is", null)
      .order("completed_at", { ascending: false })
      .limit(2000),
    supabase.from("progress_events").select("task_type, correct, total").eq("student_id", studentId).eq("event_type", "item_answered").order("created_at", { ascending: false }).limit(5000),
    supabase.from("progress_events").select("duration_seconds").eq("student_id", studentId).eq("event_type", "practice_completed").limit(5000),
    // Grammar tests, vocabulary sessions and mocks also count as study days for the streak.
    supabase
      .from("progress_events")
      .select("created_at")
      .eq("student_id", studentId)
      .in("event_type", ["grammar_test", "words_reviewed", "vocab_practice", "mock_completed"])
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);
  const rows: AttemptRow[] = (attempts ?? []).flatMap((a) => {
    const g = (Array.isArray(a.group) ? a.group[0] : a.group) as { exam_part: string; skill: string } | null;
    return g ? [{ item_group_id: a.item_group_id!, exam_part: g.exam_part, skill: g.skill, score: Number(a.score ?? 0), max_score: Number(a.max_score ?? 0), completed_at: a.completed_at! }] : [];
  });
  const events = (answers ?? []) as AnswerEvent[];
  return {
    parts: partStats(ALL_PARTS, rows),
    types: typeStats(events),
    streak: streak([...rows.map((r) => r.completed_at), ...(otherDays ?? []).map((e) => e.created_at as string)]),
    totals: {
      sets: rows.length,
      questions: events.reduce((n, e) => n + (e.total ?? 0), 0),
      minutes: Math.round((completed ?? []).reduce((n, e) => n + (e.duration_seconds ?? 0), 0) / 60),
    },
  };
}
