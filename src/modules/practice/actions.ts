"use server";

import { recordAssignmentProgress } from "@/modules/assignments/progress";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { scoreAll, type ItemKey, type TaskType } from "./marking";
import { REVEAL_AFTER_ATTEMPTS, type ItemFeedback, type PracticeResult } from "./types";

const input = z.object({
  groupId: z.uuid(),
  answers: z.record(z.string(), z.string().max(200)),
  startedAt: z.iso.datetime().optional(),
});

/**
 * Marks a practice set ON THE SERVER. Answer keys are read with the service role
 * only after the caller has been shown to be allowed to see the set (RLS on the user client).
 */
export async function submitPractice(raw: unknown): Promise<PracticeResult | { error: string }> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { error: "invalid" };
  const { groupId, answers, startedAt } = parsed.data;

  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active") return { error: "auth" };

  // 1. Visibility check AS THE USER (RLS): may this person see this set at all?
  const supabase = await createClient();
  const { data: visible } = await supabase.from("item_groups").select("id, purpose").eq("id", groupId).maybeSingle();
  // Sets reserved for mock exams cannot be practised: practice would reveal their answers.
  if (!visible || visible.purpose === "mock") return { error: "not_found" };

  // 2. Only then read protected columns (transcript, keys, explanations) on the server.
  const admin = createAdminClient();
  const { data: group } = await admin
    .from("item_groups")
    .select("id, skill, exam_part, transcript, items(id, number, task_type, options)")
    .eq("id", groupId)
    .maybeSingle();
  if (!group) return { error: "not_found" };

  const items = (group.items ?? []) as { id: string; number: number; task_type: TaskType; options: { key: string; text: string }[] | null }[];
  const [{ data: keyRows }, { data: explRows }] = await Promise.all([
    admin.from("item_keys").select("item_id, correct_option, accepted_answers, word_limit_rule").in("item_id", items.map((i) => i.id)),
    admin.from("items").select("id, explanation").in("id", items.map((i) => i.id)),
  ]);
  const keys: Record<string, ItemKey> = {};
  for (const k of keyRows ?? []) keys[k.item_id] = k;
  const explanations: Record<string, ItemFeedback["explanation"]> = {};
  for (const e of explRows ?? []) explanations[e.id] = e.explanation;

  const { results, score, max } = scoreAll(items, answers, keys);

  // Attempts 1 and 2: only right/wrong marks. From attempt 3: correct answers, explanations, transcript.
  // Decided here on the server, so hidden answers never reach the browser early.
  const { count: previous } = await admin
    .from("exercise_attempts")
    .select("id", { count: "exact", head: true })
    .eq("item_group_id", groupId)
    .eq("student_id", profile.id)
    .not("completed_at", "is", null);
  const attempt = (previous ?? 0) + 1;
  const revealed = attempt >= REVEAL_AFTER_ATTEMPTS;

  const feedback: Record<string, ItemFeedback> = {};
  for (const item of items) {
    const key = keys[item.id];
    const correctAnswer =
      item.task_type === "gap_fill_open"
        ? (key?.accepted_answers ?? []).join(" / ")
        : (key?.correct_option ?? "");
    feedback[item.id] = {
      ...results[item.id],
      given: answers[item.id] ?? "",
      correctAnswer: revealed ? correctAnswer : null,
      explanation: revealed ? (explanations[item.id] ?? null) : null,
    };
  }

  // Practice results are written by the server (students have no insert rights on these tables).
  const now = new Date();
  const started = startedAt ? new Date(startedAt) : now;
  await admin.from("exercise_attempts").insert({
    item_group_id: groupId,
    student_id: profile.id,
    answers,
    score,
    max_score: max,
    started_at: started.toISOString(),
    completed_at: now.toISOString(),
  });
  const durationSeconds = Math.max(0, Math.round((now.getTime() - started.getTime()) / 1000));
  await admin.from("progress_events").insert(
    items.map((item) => ({
      student_id: profile.id,
      event_type: "item_answered",
      skill: group.skill,
      exam_part: group.exam_part,
      task_type: item.task_type,
      ref_id: item.id,
      correct: results[item.id].correct ? 1 : 0,
      total: 1,
    })),
  );
  await recordAssignmentProgress(profile.id, groupId, score);
  await admin.from("progress_events").insert({
    student_id: profile.id,
    event_type: "practice_completed",
    skill: group.skill,
    exam_part: group.exam_part,
    ref_id: groupId,
    correct: score,
    total: max,
    duration_seconds: durationSeconds,
  });

  return {
    score,
    max,
    feedback,
    transcript: revealed && group.skill === "listening" ? group.transcript : null,
    attempt,
    revealed,
  };
}
