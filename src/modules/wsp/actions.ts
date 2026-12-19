"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { countWords } from "@/modules/exam/mock";
import { loadSpeaking, RECORDINGS_BUCKET } from "@/modules/exam/server";
import { ALL_PARTS, listPracticeSets, type PracticeSkill } from "./queries";

const loc = (lang: string): Locale => (hasLocale(lang) ? lang : defaultLocale);

async function student() {
  const p = await getSessionProfile();
  return p && p.status === "active" ? p : null;
}

/** The student's own draft (only drafts can change). */
async function ownDraft(id: string) {
  const me = await student();
  if (!me || !z.uuid().safeParse(id).success) return null;
  const { data } = await createAdminClient().from("practice_submissions").select("id, student_id, skill, writing_set_id, speaking_set_id, parts, status").eq("id", id).maybeSingle();
  if (!data || data.student_id !== me.id || data.status !== "draft") return null;
  return data;
}

/** Start practising some parts of a set (or continue the open draft for exactly those parts). */
export async function startPractice(lang: string, skill: PracticeSkill, setId: string, fd: FormData) {
  const l = loc(lang);
  const me = await student();
  if (!me || (skill !== "writing" && skill !== "speaking") || !z.uuid().safeParse(setId).success) redirect(`/${l}/practice/${skill}`);
  const parts = ALL_PARTS[skill].filter((p) => fd.getAll("parts").map(String).includes(p));
  if (!parts.length) redirect(`/${l}/practice/${skill}?error=parts`);
  const open = await listPracticeSets(skill);
  if (!open.some((s) => s.id === setId)) redirect(`/${l}/practice/${skill}`);
  const admin = createAdminClient();
  const col = skill === "writing" ? "writing_set_id" : "speaking_set_id";
  const { data: drafts } = await admin.from("practice_submissions").select("id, parts").eq("student_id", me.id).eq(col, setId).eq("status", "draft");
  const same = (drafts ?? []).find((d) => d.parts.length === parts.length && parts.every((p) => d.parts.includes(p)));
  const id =
    same?.id ??
    (await admin.from("practice_submissions").insert({ student_id: me.id, skill, [col]: setId, parts }).select("id").single()).data?.id;
  if (!id) redirect(`/${l}/practice/${skill}?error=start`);
  redirect(`/${l}/practice/${skill}/${id}`);
}

const textsSchema = z.record(z.uuid(), z.string().max(6000)).refine((o) => Object.keys(o).length <= 3);

/** Autosave of a Writing practice draft. */
export async function savePracticeWriting(id: string, texts: Record<string, string>): Promise<{ ok: boolean }> {
  const p = await ownDraft(id);
  const parsed = textsSchema.safeParse(texts);
  if (!p || p.skill !== "writing" || !parsed.success) return { ok: false };
  const admin = createAdminClient();
  const [{ data: tasks }, { data: existing }] = await Promise.all([
    admin.from("writing_tasks").select("id, part").eq("set_id", p.writing_set_id!),
    admin.from("writing_submissions").select("id, writing_task_id").eq("practice_id", id),
  ]);
  const allowed = new Set((tasks ?? []).filter((t) => p.parts.includes(t.part)).map((t) => t.id));
  for (const [taskId, raw] of Object.entries(parsed.data)) {
    if (!allowed.has(taskId)) continue;
    const body = raw.replace(/\r\n/g, "\n");
    const row = (existing ?? []).find((e) => e.writing_task_id === taskId);
    const { error } = row
      ? await admin.from("writing_submissions").update({ body, word_count: countWords(body) }).eq("id", row.id)
      : await admin.from("writing_submissions").insert({ student_id: p.student_id, writing_task_id: taskId, practice_id: id, body, word_count: countWords(body) });
    if (error) return { ok: false };
  }
  return { ok: true };
}

const MIME_EXT: Record<string, string> = { "audio/webm": "webm", "audio/ogg": "ogg", "audio/mp4": "m4a", "audio/mpeg": "mp3", "audio/wav": "wav", "audio/aac": "aac", "audio/x-m4a": "m4a" };

async function speakingSlot(id: string, taskId: string, index: number) {
  if (!z.uuid().safeParse(taskId).success || !Number.isInteger(index) || index < 0 || index > 5) return null;
  const p = await ownDraft(id);
  if (!p || p.skill !== "speaking") return null;
  const set = await loadSpeaking(p.speaking_set_id!);
  const task = set?.tasks.find((t) => t.id === taskId);
  if (!task || !p.parts.includes(task.part) || !task.recordings.some((r) => r.index === index)) return null;
  return p;
}

/** One-time upload link for an answer. In practice a new take replaces the old one. */
export async function requestPracticeUpload(id: string, taskId: string, index: number, mime: string): Promise<{ ok: true; path: string; token: string } | { ok: false }> {
  const ext = MIME_EXT[mime.split(";")[0].trim()];
  const p = ext ? await speakingSlot(id, taskId, index) : null;
  if (!p) return { ok: false };
  const path = `${p.student_id}/practice/${id}/${taskId}-${index}-${Date.now()}.${ext}`;
  const { data, error } = await createAdminClient().storage.from(RECORDINGS_BUCKET).createSignedUploadUrl(path);
  return error || !data ? { ok: false } : { ok: true, path, token: data.token };
}

export async function confirmPracticeRecording(id: string, taskId: string, index: number, path: string, seconds: number): Promise<{ ok: boolean }> {
  const p = await speakingSlot(id, taskId, index);
  if (!p || !path.startsWith(`${p.student_id}/practice/${id}/${taskId}-${index}-`)) return { ok: false };
  const admin = createAdminClient();
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data: files } = await admin.storage.from(RECORDINGS_BUCKET).list(folder, { search: name });
  if (!files?.some((f) => f.name === name)) return { ok: false };
  // replace an earlier take of the same question (and remove its file)
  const { data: old } = await admin.from("speaking_recordings").select("id, storage_path").eq("practice_id", id).eq("speaking_task_id", taskId).eq("question_index", index);
  if (old?.length) {
    await admin.storage.from(RECORDINGS_BUCKET).remove(old.map((o) => o.storage_path));
    await admin.from("speaking_recordings").delete().in("id", old.map((o) => o.id));
  }
  const duration = Number.isFinite(seconds) ? Math.max(0, Math.min(600, Math.round(seconds * 100) / 100)) : null;
  const { error } = await admin.from("speaking_recordings").insert({ student_id: p.student_id, speaking_task_id: taskId, practice_id: id, question_index: index, storage_path: path, duration_seconds: duration });
  return { ok: !error };
}

/** Send the work for marking. It cannot be changed afterwards. */
export async function submitPractice(lang: string, id: string, texts?: Record<string, string>) {
  const l = loc(lang);
  const p = await ownDraft(id);
  if (!p) redirect(`/${l}/practice/writing`);
  if (texts && p.skill === "writing") await savePracticeWriting(id, texts);
  const admin = createAdminClient();
  const back = `/${l}/practice/${p.skill}/${id}`;
  if (p.skill === "writing") {
    const { data } = await admin.from("writing_submissions").select("word_count").eq("practice_id", id);
    if (!(data ?? []).some((s) => s.word_count > 0)) redirect(`${back}?error=empty`);
  } else {
    const { count } = await admin.from("speaking_recordings").select("id", { count: "exact", head: true }).eq("practice_id", id);
    if (!count) redirect(`${back}?error=empty`);
  }
  const now = new Date().toISOString();
  await admin.from("practice_submissions").update({ status: "submitted", submitted_at: now }).eq("id", id).eq("status", "draft");
  if (p.skill === "writing") await admin.from("writing_submissions").update({ status: "submitted", submitted_at: now }).eq("practice_id", id);
  await admin.from("progress_events").insert({ student_id: p.student_id, event_type: "practice_submitted", skill: p.skill, ref_id: id, data: { parts: p.parts } });
  revalidatePath(`/${l}/practice/${p.skill}`);
  redirect(`${back}?sent=1`);
}

/** Throw away a draft (and its recordings). */
export async function deletePractice(lang: string, id: string) {
  const l = loc(lang);
  const p = await ownDraft(id);
  if (!p) redirect(`/${l}/practice/writing`);
  const admin = createAdminClient();
  const { data: recs } = await admin.from("speaking_recordings").select("storage_path").eq("practice_id", id);
  if (recs?.length) await admin.storage.from(RECORDINGS_BUCKET).remove(recs.map((r) => r.storage_path));
  await admin.from("practice_submissions").delete().eq("id", id);
  redirect(`/${l}/practice/${p.skill}`);
}
