"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { currentSection, finishSection, isOver, MOCK_SKILLS, newMockState, PARTS, type MockSkill } from "./mock";
import { finalizeAttempt, getOwnAttempt, refreshAttempt, saveState, sectionsOf, type Composition } from "./server";

const loc = (lang: string): Locale => (hasLocale(lang) ? lang : defaultLocale);

/** Start (or resume) a mock. Listening always runs before Reading. */
export async function startMock(lang: string, formId: string, fd: FormData) {
  const l = loc(lang);
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active" || !z.uuid().safeParse(formId).success) redirect(`/${l}/mock`);
  const supabase = await createClient(); // RLS: only published forms
  const { data: form } = await supabase.from("exam_forms").select("id, composition").eq("id", formId).eq("status", "published").maybeSingle();
  if (!form) redirect(`/${l}/mock`);
  const offered = sectionsOf(form.composition as Composition);
  const chosen = String(fd.get("sections") ?? "").split(",").filter((s): s is MockSkill => (MOCK_SKILLS as readonly string[]).includes(s) && offered.includes(s as MockSkill));
  if (!chosen.length) redirect(`/${l}/mock`);
  const mode = fd.get("mode") === "practice" ? "practice" : "exam";

  const admin = createAdminClient();
  // One open attempt per form: resume it instead of starting another.
  const { data: open } = await admin.from("exam_attempts").select("id").eq("student_id", profile.id).eq("form_id", formId).eq("status", "in_progress").maybeSingle();
  if (open) redirect(`/${l}/mock/attempt/${open.id}`);

  const state = newMockState(chosen, mode === "exam");
  const { data: attempt, error } = await admin
    .from("exam_attempts")
    .insert({ student_id: profile.id, form_id: formId, mode, section_deadlines: state, current_section: currentSection(state) })
    .select("id")
    .single();
  if (error || !attempt) redirect(`/${l}/mock?error=start`);
  redirect(`/${l}/mock/attempt/${attempt.id}`);
}

const answersSchema = z.record(z.uuid(), z.string().max(100)).refine((o) => Object.keys(o).length <= 40);

async function ownRunningAttempt(attemptId: string) {
  const profile = await getSessionProfile();
  if (!profile || !z.uuid().safeParse(attemptId).success) return null;
  const attempt = await getOwnAttempt(profile, attemptId);
  if (!attempt || attempt.status !== "in_progress") return null;
  return attempt;
}

/** Autosave for the current section. Refused once the section's time is up (server clock). */
export async function saveMockAnswers(attemptId: string, answers: Record<string, string>): Promise<{ ok: boolean; reason?: "time" | "invalid" }> {
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt) return { ok: false, reason: "invalid" };
  const parsed = answersSchema.safeParse(answers);
  if (!parsed.success) return { ok: false, reason: "invalid" };
  const skill = currentSection(attempt.state);
  if (!skill) return { ok: false, reason: "time" };
  if (isOver(attempt.state.sections[skill])) return { ok: false, reason: "time" };

  // Only items of the CURRENT section's sets can be answered.
  const admin = createAdminClient();
  const groupIds = PARTS[skill].map((p) => attempt.composition[p]).filter(Boolean) as string[];
  const { data: items } = await admin.from("items").select("id").in("group_id", groupIds);
  const allowed = new Set((items ?? []).map((i) => i.id));
  const now = new Date().toISOString();
  const rows = Object.entries(parsed.data)
    .filter(([id]) => allowed.has(id))
    .map(([item_id, answer]) => ({ attempt_id: attemptId, item_id, answer: answer.trim(), autosaved_at: now }));
  if (rows.length) {
    const { error } = await admin.from("attempt_responses").upsert(rows, { onConflict: "attempt_id,item_id" });
    if (error) return { ok: false, reason: "invalid" };
  }
  return { ok: true };
}

/** Exam mode: each recording may be played `play_count` times (twice). Counted on the server. */
export async function registerPlay(attemptId: string, groupId: string): Promise<{ ok: boolean; used: number }> {
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt || currentSection(attempt.state) !== "listening" || isOver(attempt.state.sections.listening)) return { ok: false, used: 99 };
  if (!PARTS.listening.some((p) => attempt.composition[p] === groupId)) return { ok: false, used: 99 };
  if (attempt.mode === "practice") return { ok: true, used: 0 };
  const admin = createAdminClient();
  const [{ data: g }, { count }] = await Promise.all([
    admin.from("item_groups").select("play_count").eq("id", groupId).single(),
    admin.from("audio_play_log").select("id", { count: "exact", head: true }).eq("attempt_id", attemptId).eq("group_id", groupId),
  ]);
  const used = count ?? 0;
  if (used >= (g?.play_count ?? 2)) return { ok: false, used };
  const { error } = await admin.from("audio_play_log").insert({ attempt_id: attemptId, group_id: groupId, play_number: used + 1 });
  if (error) return { ok: false, used }; // two clicks at once: the unique play number stops the second
  return { ok: true, used: used + 1 };
}

/** Finish the current section (button, or the timer reaching zero). The last section marks the exam. */
export async function finishMockSection(lang: string, attemptId: string, answers: Record<string, string>) {
  const l = loc(lang);
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt) redirect(`/${l}/mock`);
  await saveMockAnswers(attemptId, answers); // last save; refused automatically if the time is already up
  const fresh = await refreshAttempt(attempt);
  if (fresh.status === "in_progress") {
    const skill = currentSection(fresh.state);
    if (skill) {
      const state = finishSection(fresh.state, skill);
      await saveState(attemptId, state);
      if (!currentSection(state)) await finalizeAttempt({ ...fresh, state });
    }
  }
  revalidatePath(`/${l}/mock`);
  redirect(`/${l}/mock/attempt/${attemptId}`);
}
