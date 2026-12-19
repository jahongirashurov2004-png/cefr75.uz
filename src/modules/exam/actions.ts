"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { countWords, currentSection, finishSection, GRACE_MS, isObjective, isOver, isWaiting, MOCK_SKILLS, newMockState, PARTS, startSection, type MockSkill } from "./mock";
import { finalizeAttempt, getOwnAttempt, loadSpeaking, RECORDINGS_BUCKET, refreshAttempt, saveState, sectionsOf, type Composition } from "./server";

const loc = (lang: string): Locale => (hasLocale(lang) ? lang : defaultLocale);

/** Start (or resume) a mock. Sections run in the official order: Listening, Reading, Writing, Speaking. */
export async function startMock(lang: string, formId: string, fd: FormData) {
  const l = loc(lang);
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active" || !z.uuid().safeParse(formId).success) redirect(`/${l}/mock`);
  const supabase = await createClient(); // RLS: only published forms
  const { data: form } = await supabase.from("exam_forms").select("id, composition").eq("id", formId).eq("status", "published").maybeSingle();
  if (!form) redirect(`/${l}/mock`);
  const offered = sectionsOf(form.composition as Composition);
  const chosen = fd.getAll("sections").flatMap((v) => String(v).split(",")).filter((s): s is MockSkill => (MOCK_SKILLS as readonly string[]).includes(s) && offered.includes(s as MockSkill));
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
  if (!isObjective(skill)) return { ok: false, reason: "invalid" };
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

const writingSchema = z.record(z.uuid(), z.string().max(6000)).refine((o) => Object.keys(o).length <= 3);

/** Autosave of the Writing section (one text per task). Refused once the section's time is up. */
export async function saveMockWriting(attemptId: string, texts: Record<string, string>): Promise<{ ok: boolean; reason?: "time" | "invalid" }> {
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt) return { ok: false, reason: "invalid" };
  const parsed = writingSchema.safeParse(texts);
  if (!parsed.success || currentSection(attempt.state) !== "writing" || !attempt.composition.W) return { ok: false, reason: "invalid" };
  if (isOver(attempt.state.sections.writing)) return { ok: false, reason: "time" };
  const admin = createAdminClient();
  const [{ data: tasks }, { data: existing }] = await Promise.all([
    admin.from("writing_tasks").select("id").eq("set_id", attempt.composition.W),
    admin.from("writing_submissions").select("id, writing_task_id").eq("attempt_id", attemptId),
  ]);
  const allowed = new Set((tasks ?? []).map((t) => t.id));
  for (const [taskId, raw] of Object.entries(parsed.data)) {
    if (!allowed.has(taskId)) continue;
    const body = raw.replace(/\r\n/g, "\n");
    const row = (existing ?? []).find((e) => e.writing_task_id === taskId);
    const { error } = row
      ? await admin.from("writing_submissions").update({ body, word_count: countWords(body) }).eq("id", row.id)
      : await admin.from("writing_submissions").insert({ student_id: attempt.student_id, writing_task_id: taskId, attempt_id: attemptId, body, word_count: countWords(body) });
    if (error) return { ok: false, reason: "invalid" };
  }
  return { ok: true };
}

/** Speaking waits for the student (microphone check). This starts its clock. */
export async function startSpeaking(lang: string, attemptId: string) {
  const l = loc(lang);
  const attempt = await ownRunningAttempt(attemptId);
  if (attempt && isWaiting(attempt.state, "speaking")) await saveState(attemptId, startSection(attempt.state, "speaking"));
  redirect(`/${l}/mock/attempt/${attemptId}`);
}

/** Finish the exam without Speaking (e.g. no microphone). Speaking is then left out of the result. */
export async function skipSpeaking(lang: string, attemptId: string) {
  const l = loc(lang);
  const attempt = await ownRunningAttempt(attemptId);
  if (attempt && isWaiting(attempt.state, "speaking")) {
    const order = attempt.state.order.filter((s) => s !== "speaking");
    const sections = { ...attempt.state.sections };
    delete sections.speaking;
    const state = { ...attempt.state, order, sections };
    if (!order.length) {
      // nothing was taken: drop the attempt instead of storing an empty result
      await createAdminClient().from("exam_attempts").delete().eq("id", attemptId);
      redirect(`/${l}/mock`);
    }
    await saveState(attemptId, state);
    await finalizeAttempt({ ...attempt, state });
    revalidatePath(`/${l}/mock`);
    redirect(`/${l}/mock/result/${attemptId}`);
  }
  redirect(`/${l}/mock/attempt/${attemptId}`);
}

const MIME_EXT: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/aac": "aac", "audio/x-m4a": "m4a" };

/** Is this question part of the attempt's Speaking set, and still allowed (running section, not yet recorded)? */
async function speakingSlot(attemptId: string, taskId: string, index: number, uploadGraceMs: number) {
  if (!z.uuid().safeParse(taskId).success || !Number.isInteger(index) || index < 0 || index > 5) return null;
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt || currentSection(attempt.state) !== "speaking" || !attempt.composition.S) return null;
  const sec = attempt.state.sections.speaking;
  if (!sec?.started_at || isOver(sec, new Date(), GRACE_MS + uploadGraceMs)) return null;
  const set = await loadSpeaking(attempt.composition.S);
  const task = set?.tasks.find((t) => t.id === taskId);
  if (!task || !task.recordings.some((r) => r.index === index)) return null;
  return { attempt, task };
}

/** A one-time upload link for one answer. The file goes straight to the private recordings bucket. */
export async function requestRecordingUpload(attemptId: string, taskId: string, index: number, mime: string): Promise<{ ok: true; path: string; token: string } | { ok: false }> {
  const base = mime.split(";")[0].trim();
  const ext = MIME_EXT[base];
  if (!ext) return { ok: false };
  const slot = await speakingSlot(attemptId, taskId, index, 0);
  if (!slot) return { ok: false };
  const admin = createAdminClient();
  const { count } = await admin.from("speaking_recordings").select("id", { count: "exact", head: true }).eq("attempt_id", attemptId).eq("speaking_task_id", taskId).eq("question_index", index);
  if (count) return { ok: false }; // one answer per question, as in the exam
  const path = `${slot.attempt.student_id}/${attemptId}/${taskId}-${index}.${ext}`;
  const { data, error } = await admin.storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path, { upsert: true });
  if (error || !data) return { ok: false };
  return { ok: true, path, token: data.token };
}

/** After the upload: check the file is there and register the answer. Two minutes are allowed for slow uploads. */
export async function confirmRecording(attemptId: string, taskId: string, index: number, path: string, seconds: number): Promise<{ ok: boolean }> {
  const slot = await speakingSlot(attemptId, taskId, index, 120_000);
  if (!slot || !path.startsWith(`${slot.attempt.student_id}/${attemptId}/${taskId}-${index}.`)) return { ok: false };
  const admin = createAdminClient();
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data: files } = await admin.storage.from(RECORDINGS_BUCKET).list(folder, { search: name });
  if (!files?.some((f) => f.name === name)) return { ok: false };
  const duration = Number.isFinite(seconds) ? Math.max(0, Math.min(600, Math.round(seconds * 100) / 100)) : null;
  const { error } = await admin
    .from("speaking_recordings")
    .insert({ student_id: slot.attempt.student_id, speaking_task_id: taskId, attempt_id: attemptId, question_index: index, storage_path: path, duration_seconds: duration });
  return { ok: !error || error.message.includes("duplicate") };
}

/** Finish the current section (button, or the timer reaching zero). The last section closes the exam. */
export async function finishMockSection(lang: string, attemptId: string, answers: Record<string, string>, writing?: Record<string, string>) {
  const l = loc(lang);
  const attempt = await ownRunningAttempt(attemptId);
  if (!attempt) redirect(`/${l}/mock`);
  const current = currentSection(attempt.state);
  // last save; refused automatically if the time is already up
  if (current && isObjective(current)) await saveMockAnswers(attemptId, answers);
  if (current === "writing" && writing) await saveMockWriting(attemptId, writing);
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
