import "server-only";
import { createClient } from "@/lib/supabase/server";
import { isLearned } from "./srs";

export type Word = {
  id: string;
  word: string;
  part_of_speech: string | null;
  translation: { uz?: string; ru?: string };
  definition: string | null;
  example: string | null;
  synonyms: string[];
  collocations: string[];
  ipa: string | null;
  level: string | null;
  topic: string | null;
};
export type MyCard = { vocab_item_id: string; ease: number; interval_days: number; repetitions: number; due_at: string; in_notebook: boolean; note: string | null };

const WORD_COLS = "id, word, part_of_speech, translation, definition, example, synonyms, collocations, ipa, level, topic";

async function myCards(studentId: string): Promise<MyCard[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("vocab_reviews").select("vocab_item_id, ease, interval_days, repetitions, due_at, in_notebook, note").eq("student_id", studentId);
  return (data ?? []).map((c) => ({ ...c, ease: Number(c.ease) }));
}

export type VocabStats = { learning: number; learned: number; due: number; notebook: number };
export function statsOf(cards: MyCard[], now: number): VocabStats {
  return {
    learning: cards.filter((c) => !isLearned(c)).length,
    learned: cards.filter((c) => isLearned(c)).length,
    due: cards.filter((c) => new Date(c.due_at).getTime() <= now).length,
    notebook: cards.filter((c) => c.in_notebook).length,
  };
}

/** Topics with word counts and how many of them this student is learning. */
export async function listVocabTopics(studentId: string) {
  const supabase = await createClient();
  const [{ data: items }, cards, { data: lists }] = await Promise.all([
    supabase.from("vocab_items").select("id, topic, level").eq("status", "published"),
    myCards(studentId),
    supabase.from("vocab_topics").select("slug, title").eq("status", "published"),
  ]);
  const titles = new Map((lists ?? []).map((l) => [l.slug, l.title as { en?: string; uz?: string; ru?: string }]));
  const mine = new Map(cards.map((c) => [c.vocab_item_id, c]));
  const topics = new Map<string, { topic: string; words: number; learning: number; learned: number; levels: Set<string> }>();
  for (const i of items ?? []) {
    const k = i.topic ?? "other";
    if (!titles.has(k)) continue; // words of an unpublished list stay hidden
    const t = topics.get(k) ?? { topic: k, words: 0, learning: 0, learned: 0, levels: new Set<string>() };
    t.words++;
    if (i.level) t.levels.add(i.level);
    const c = mine.get(i.id);
    if (c) {
      if (isLearned(c)) t.learned++;
      else t.learning++;
    }
    topics.set(k, t);
  }
  return {
    topics: [...topics.values()].map((t) => ({ ...t, title: titles.get(t.topic) ?? {}, levels: [...t.levels].sort() })).sort((a, b) => a.topic.localeCompare(b.topic)),
    stats: statsOf(cards, Date.now()),
  };
}

export async function getTopicWords(studentId: string, topic: string) {
  const supabase = await createClient();
  const [{ data }, cards] = await Promise.all([
    supabase.from("vocab_items").select(WORD_COLS).eq("status", "published").eq("topic", topic).order("level").order("word"),
    myCards(studentId),
  ]);
  const mine = new Map(cards.map((c) => [c.vocab_item_id, c]));
  return (data ?? []).map((w) => ({ ...(w as Word), card: mine.get(w.id) ?? null }));
}

/** Words due for review now (oldest first). */
export async function dueWords(studentId: string, limit = 40) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("vocab_reviews")
    .select(`vocab_item_id, ease, interval_days, repetitions, due_at, item:vocab_items(${WORD_COLS})`)
    .eq("student_id", studentId)
    .lte("due_at", new Date().toISOString())
    .order("due_at")
    .limit(limit);
  return (data ?? []).map((r) => ({ ...((Array.isArray(r.item) ? r.item[0] : r.item) as Word), card: { ease: Number(r.ease), interval_days: r.interval_days, repetitions: r.repetitions } }));
}

export async function notebookWords(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("vocab_reviews")
    .select(`vocab_item_id, note, interval_days, item:vocab_items(${WORD_COLS})`)
    .eq("student_id", studentId)
    .eq("in_notebook", true)
    .order("vocab_item_id");
  return (data ?? [])
    .map((r) => ({ ...((Array.isArray(r.item) ? r.item[0] : r.item) as Word), note: r.note as string | null, learned: r.interval_days >= 3 }))
    .sort((a, b) => a.word.localeCompare(b.word));
}

export async function myVocabStats(studentId: string): Promise<VocabStats> {
  return statsOf(await myCards(studentId), Date.now());
}

/** The name of a published word list in the reader's language. */
export async function vocabTopicTitle(topic: string, lang: string): Promise<string | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("vocab_topics").select("title").eq("slug", topic).eq("status", "published").maybeSingle();
  const t = (data?.title ?? {}) as Record<string, string>;
  return data ? t[lang] || t.en || topic : null;
}
