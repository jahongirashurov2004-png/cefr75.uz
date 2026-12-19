import "server-only";
import { createClient } from "@/lib/supabase/server";

export type Multi3 = { uz?: string; ru?: string; en?: string };
export type GrammarRule = { title: Multi3; form?: string; use: Multi3 };
export type GrammarExample = { en: string; uz?: string; ru?: string };
export type GrammarMistake = { wrong: string; right: string; note: Multi3 };
export type GrammarExercise = { id: string; section: "practice" | "test"; position: number; kind: "choose" | "gap" | "error" | "order"; prompt: string; options: string[]; hint: string | null };
export type GrammarTopicRow = { id: string; slug: string; level: string; position: number; title: Multi3; best: number | null; done: boolean };

/** Published topics (Row-Level Security), with the student's best mini-test score. */
export async function listGrammarTopics(studentId: string): Promise<GrammarTopicRow[]> {
  const supabase = await createClient();
  const [{ data: topics }, { data: events }] = await Promise.all([
    supabase.from("grammar_topics").select("id, slug, level, position, title").eq("status", "published").order("level").order("position"),
    supabase.from("progress_events").select("ref_id, data").eq("student_id", studentId).eq("event_type", "grammar_test"),
  ]);
  const best = new Map<string, number>();
  for (const e of events ?? []) {
    const p = Number((e.data as { percent?: number } | null)?.percent ?? 0);
    if (e.ref_id) best.set(e.ref_id, Math.max(best.get(e.ref_id) ?? 0, p));
  }
  return (topics ?? []).map((t) => ({ ...t, title: t.title as Multi3, best: best.get(t.id) ?? null, done: (best.get(t.id) ?? 0) >= 80 }));
}

/** One topic with its exercises. Answers are NOT included (they stay in grammar_keys). */
export async function getGrammarTopic(slug: string) {
  const supabase = await createClient();
  const { data: t } = await supabase
    .from("grammar_topics")
    .select("id, slug, level, title, explanation, rules, examples, common_mistakes, exercises:grammar_exercises(id, section, position, kind, prompt, options, hint)")
    .eq("slug", slug)
    .maybeSingle();
  if (!t) return null;
  const exercises = ([...(t.exercises ?? [])] as GrammarExercise[]).sort((a, b) => (a.section === b.section ? a.position - b.position : a.section === "practice" ? -1 : 1));
  return {
    id: t.id as string,
    slug: t.slug as string,
    level: t.level as string,
    title: t.title as Multi3,
    explanation: (t.explanation ?? {}) as Multi3,
    rules: (t.rules ?? []) as GrammarRule[],
    examples: (t.examples ?? []) as GrammarExample[],
    mistakes: (t.common_mistakes ?? []) as GrammarMistake[],
    practice: exercises.filter((e) => e.section === "practice"),
    test: exercises.filter((e) => e.section === "test"),
  };
}
export type GrammarTopicView = NonNullable<Awaited<ReturnType<typeof getGrammarTopic>>>;
