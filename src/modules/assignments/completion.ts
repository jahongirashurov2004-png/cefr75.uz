import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { HomeworkRef } from "./kinds";

/** One student's first completion of a piece of homework, after it was set. */
export type Done = {
  at: string;
  /** Item sets: correct answers; grammar and vocabulary: percent; writing/speaking: null. */
  score: number | null;
  max: number | null;
  /** Writing/speaking: the practice to open for marking, and whether it has been marked. */
  practiceId?: string;
  marked?: boolean;
};

export type HomeworkTarget = { id: string; created_at: string; ref: HomeworkRef };

/**
 * Works out who has done each piece of homework, from records only the server writes
 * (practice attempts, progress events, Writing/Speaking practice). Read with the admin client:
 * callers must have checked that the viewer may see these students.
 */
export async function completions(targets: HomeworkTarget[], studentIds: string[]): Promise<Map<string, Map<string, Done>>> {
  const out = new Map<string, Map<string, Done>>(targets.map((t) => [t.id, new Map()]));
  if (!targets.length || !studentIds.length) return out;
  const admin = createAdminClient();
  const oldest = targets.reduce((m, t) => (t.created_at < m ? t.created_at : m), targets[0].created_at);
  const ids = (k: HomeworkRef["kind"]) => [...new Set(targets.filter((t) => t.ref.kind === k).map((t) => t.ref.id))];

  type Row = { student: string; ref: string; at: string; done: Done };
  const rows: Row[] = [];

  const sets = ids("item_group");
  if (sets.length) {
    const { data } = await admin.from("exercise_attempts").select("student_id, item_group_id, score, max_score, completed_at")
      .in("item_group_id", sets).in("student_id", studentIds).not("completed_at", "is", null).gte("completed_at", oldest);
    for (const a of data ?? []) rows.push({ student: a.student_id, ref: a.item_group_id, at: a.completed_at!, done: { at: a.completed_at!, score: Number(a.score ?? 0), max: Number(a.max_score ?? 0) } });
  }
  const topics = ids("grammar_topic");
  if (topics.length) {
    const { data } = await admin.from("progress_events").select("student_id, ref_id, data, created_at")
      .eq("event_type", "grammar_test").in("ref_id", topics).in("student_id", studentIds).gte("created_at", oldest);
    for (const e of data ?? []) {
      const pct = Number((e.data as { percent?: number } | null)?.percent ?? 0);
      rows.push({ student: e.student_id, ref: e.ref_id!, at: e.created_at, done: { at: e.created_at, score: pct, max: 100 } });
    }
  }
  const lists = ids("vocab_list");
  if (lists.length) {
    const { data } = await admin.from("progress_events").select("student_id, correct, total, data, created_at")
      .eq("event_type", "vocab_practice").in("student_id", studentIds).gte("created_at", oldest);
    for (const e of data ?? []) {
      const topic = (e.data as { topic?: string } | null)?.topic;
      if (!topic || !lists.includes(topic)) continue;
      const pct = e.total ? Math.round((100 * (e.correct ?? 0)) / e.total) : 0;
      rows.push({ student: e.student_id, ref: topic, at: e.created_at, done: { at: e.created_at, score: pct, max: 100 } });
    }
  }
  for (const [kind, col] of [["writing_set", "writing_set_id"], ["speaking_set", "speaking_set_id"]] as const) {
    const wanted = ids(kind);
    if (!wanted.length) continue;
    const { data } = await admin.from("practice_submissions").select(`id, student_id, ${col}, status, submitted_at`)
      .in(col, wanted).in("student_id", studentIds).in("status", ["submitted", "marked"]).gte("submitted_at", oldest);
    for (const p of (data ?? []) as unknown as Record<string, string>[]) {
      rows.push({ student: p.student_id, ref: p[col], at: p.submitted_at, done: { at: p.submitted_at, score: null, max: null, practiceId: p.id, marked: p.status === "marked" } });
    }
  }

  rows.sort((a, b) => a.at.localeCompare(b.at));
  for (const t of targets) {
    const m = out.get(t.id)!;
    for (const r of rows) if (r.ref === t.ref.id && r.at >= t.created_at && !m.has(r.student)) m.set(r.student, r.done);
  }
  return out;
}
