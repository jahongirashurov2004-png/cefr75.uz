"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { schedule, type Grade } from "./srs";

/** Vocabulary belongs to the student: their own rows in vocab_reviews (Row-Level Security: own rows only). */
async function me() {
  const profile = await getSessionProfile();
  return profile && profile.status === "active" ? profile : null;
}

/** Add every word of a topic to "my words": they come up in the daily review from today. */
export async function startLearning(lang: string, topic: string): Promise<{ ok: boolean; added: number }> {
  const profile = await me();
  if (!profile || !/^[a-z0-9_-]{1,40}$/.test(topic)) return { ok: false, added: 0 };
  const supabase = await createClient();
  const { data: items } = await supabase.from("vocab_items").select("id").eq("status", "published").eq("topic", topic);
  const rows = (items ?? []).map((i) => ({ student_id: profile.id, vocab_item_id: i.id }));
  if (!rows.length) return { ok: false, added: 0 };
  const { error, count } = await supabase.from("vocab_reviews").upsert(rows, { onConflict: "student_id,vocab_item_id", ignoreDuplicates: true, count: "exact" });
  revalidatePath(`/${lang}/vocabulary`);
  return { ok: !error, added: count ?? 0 };
}

/** Star or un-star a word in the personal notebook (it also joins the review). */
export async function setNotebook(itemId: string, on: boolean): Promise<{ ok: boolean }> {
  const profile = await me();
  if (!profile || !z.uuid().safeParse(itemId).success) return { ok: false };
  const supabase = await createClient();
  const { data: row } = await supabase.from("vocab_reviews").select("vocab_item_id").eq("student_id", profile.id).eq("vocab_item_id", itemId).maybeSingle();
  const { error } = row
    ? await supabase.from("vocab_reviews").update({ in_notebook: on }).eq("student_id", profile.id).eq("vocab_item_id", itemId)
    : await supabase.from("vocab_reviews").insert({ student_id: profile.id, vocab_item_id: itemId, in_notebook: on });
  return { ok: !error };
}

export async function saveNote(itemId: string, note: string): Promise<{ ok: boolean }> {
  const profile = await me();
  if (!profile || !z.uuid().safeParse(itemId).success) return { ok: false };
  const supabase = await createClient();
  const { error } = await supabase.from("vocab_reviews").update({ note: note.trim().slice(0, 500) || null }).eq("student_id", profile.id).eq("vocab_item_id", itemId);
  return { ok: !error };
}

const grades = ["again", "hard", "good", "easy"] as const;

/** Rate one card in the review; the next date is calculated on the server. */
export async function gradeWord(itemId: string, grade: Grade): Promise<{ ok: boolean; due_at?: string }> {
  const profile = await me();
  if (!profile || !z.uuid().safeParse(itemId).success || !grades.includes(grade)) return { ok: false };
  const supabase = await createClient();
  const { data: card } = await supabase.from("vocab_reviews").select("ease, interval_days, repetitions").eq("student_id", profile.id).eq("vocab_item_id", itemId).maybeSingle();
  if (!card) return { ok: false };
  const next = schedule({ ease: Number(card.ease), interval_days: card.interval_days, repetitions: card.repetitions }, grade);
  const { error } = await supabase
    .from("vocab_reviews")
    .update({ ...next, last_reviewed_at: new Date().toISOString() })
    .eq("student_id", profile.id)
    .eq("vocab_item_id", itemId);
  return { ok: !error, due_at: next.due_at };
}

/** Saves a finished activity or review session to the student's progress (streak, activity). */
export async function recordVocabSession(kind: "review" | "flashcards" | "meaning" | "spelling" | "gap", topic: string | null, correct: number, total: number): Promise<void> {
  const profile = await me();
  if (!profile || profile.role !== "student" || total <= 0 || total > 200 || correct < 0 || correct > total) return;
  await createAdminClient()
    .from("progress_events")
    .insert({ student_id: profile.id, event_type: kind === "review" ? "words_reviewed" : "vocab_practice", skill: "vocabulary", correct, total, data: { kind, topic } });
}
