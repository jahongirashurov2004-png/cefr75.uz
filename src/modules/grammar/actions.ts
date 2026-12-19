"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { markGrammar, percent, type GrammarKind, type GrammarResult } from "./marking";

async function exercisesWithKeys(ids: string[]) {
  // The exercise must be visible to this user (published topic) — checked with their own client.
  const supabase = await createClient();
  const { data: visible } = await supabase.from("grammar_exercises").select("id, topic_id, section, kind").in("id", ids);
  if (!visible?.length) return [];
  const { data: keys } = await createAdminClient().from("grammar_keys").select("exercise_id, answers, explanation").in("exercise_id", visible.map((v) => v.id));
  return visible.map((v) => {
    const k = (keys ?? []).find((x) => x.exercise_id === v.id);
    return { ...v, answers: (k?.answers ?? []) as string[], explanation: (k?.explanation ?? null) as Record<string, string> | null };
  });
}

/** Practice: check one answer and explain it straight away. */
export async function checkGrammar(exerciseId: string, answer: string): Promise<GrammarResult | null> {
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active" || !z.uuid().safeParse(exerciseId).success || answer.length > 300) return null;
  const [ex] = await exercisesWithKeys([exerciseId]);
  if (!ex || ex.section !== "practice") return null;
  return { id: ex.id, correct: markGrammar(ex.kind as GrammarKind, answer, ex.answers), answers: ex.answers, explanation: ex.explanation };
}

const testSchema = z.record(z.uuid(), z.string().max(300)).refine((o) => Object.keys(o).length <= 30);

/** Mini-test: all answers at once, marked on the server; the score is saved to the student's progress. */
export async function submitGrammarTest(topicId: string, answers: Record<string, string>): Promise<{ percent: number; results: GrammarResult[] } | null> {
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active" || !z.uuid().safeParse(topicId).success) return null;
  const parsed = testSchema.safeParse(answers);
  if (!parsed.success) return null;
  const supabase = await createClient();
  const { data: all } = await supabase.from("grammar_exercises").select("id").eq("topic_id", topicId).eq("section", "test");
  const exercises = await exercisesWithKeys((all ?? []).map((e) => e.id));
  if (!exercises.length) return null;
  const results = exercises.map((ex) => ({ id: ex.id, correct: markGrammar(ex.kind as GrammarKind, parsed.data[ex.id], ex.answers), answers: ex.answers, explanation: ex.explanation }));
  const score = percent(results);
  if (profile.role === "student") {
    await createAdminClient().from("progress_events").insert({
      student_id: profile.id,
      event_type: "grammar_test",
      skill: "grammar",
      ref_id: topicId,
      correct: results.filter((r) => r.correct).length,
      total: results.length,
      data: { percent: score },
    });
  }
  return { percent: score, results };
}
