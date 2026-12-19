"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { validMark } from "@/modules/exam/mock";
import { applyMarks } from "@/modules/exam/server";
import { getMarkingAttempt } from "./queries";
import { getPractice } from "@/modules/wsp/queries";

const loc = (lang: string): Locale => (hasLocale(lang) ? lang : defaultLocale);

/**
 * Save the marks for one mock attempt. "draft" keeps them private to the marker;
 * "final" needs a mark for every task and part, then updates the student's result.
 * Marks can be corrected later: saving "final" again recalculates the result.
 */
export async function saveMarks(lang: string, attemptId: string, fd: FormData) {
  const l = loc(lang);
  const profile = await getSessionProfile();
  if (!profile || !z.uuid().safeParse(attemptId).success) redirect(`/${l}/teacher/marking`);
  const a = await getMarkingAttempt(profile, attemptId);
  if (!a) redirect(`/${l}/teacher/marking?error=access`);
  // Once a result is out, changes are always final (a draft would hide marks the student already sees).
  const final = fd.get("intent") === "final" || a.status === "marked";
  const back = `/${l}/teacher/marking/${attemptId}`;

  type Row = { kind: "writing" | "speaking"; taskId: string; part: string; max: number; mark: number | null; comments: string; submissionId: string | null };
  const rows: Row[] = [];
  const read = (key: string) => {
    const raw = String(fd.get(key) ?? "").trim().replace(",", ".");
    return raw === "" ? null : Number(raw);
  };
  for (const w of a.work.writing) {
    rows.push({ kind: "writing", taskId: w.task.id, part: w.task.part, max: w.task.max_mark, mark: read(`m:${w.task.id}`), comments: String(fd.get(`c:${w.task.id}`) ?? "").trim().slice(0, 3000), submissionId: w.submission?.id ?? null });
  }
  for (const s of a.work.speaking) {
    rows.push({ kind: "speaking", taskId: s.task.id, part: s.task.part, max: s.task.max_mark, mark: read(`m:${s.task.id}`), comments: String(fd.get(`c:${s.task.id}`) ?? "").trim().slice(0, 3000), submissionId: null });
  }
  if (rows.some((r) => r.mark !== null && !validMark(r.mark, r.max))) redirect(`${back}?error=mark`);
  if (final && rows.some((r) => r.mark === null)) redirect(`${back}?error=missing`);

  const admin = createAdminClient();
  for (const r of rows) {
    if (r.mark === null) continue;
    let submissionId = r.submissionId;
    if (r.kind === "writing" && !submissionId) {
      // The student wrote nothing for this task: keep an empty text so the mark (usually 0) has a home.
      const { data } = await admin
        .from("writing_submissions")
        .insert({ student_id: a.student_id, writing_task_id: r.taskId, attempt_id: a.id, body: "", word_count: 0, status: "submitted", submitted_at: new Date().toISOString() })
        .select("id")
        .single();
      submissionId = data?.id ?? null;
      if (!submissionId) redirect(`${back}?error=save`);
    }
    // One current teacher mark per task: the newest replaces the old one.
    const del = admin.from("assessments").delete().eq("attempt_id", a.id).eq("assessor_type", "teacher");
    await (r.kind === "writing" ? del.eq("writing_submission_id", submissionId!) : del.eq("speaking_task_id", r.taskId));
    const { error } = await admin.from("assessments").insert({
      student_id: a.student_id,
      attempt_id: a.id,
      writing_submission_id: r.kind === "writing" ? submissionId : null,
      speaking_task_id: r.kind === "speaking" ? r.taskId : null,
      assessor_type: "teacher",
      assessor_id: profile.id,
      mark: r.mark,
      comments: r.comments || null,
      criteria: { part: r.part, guide: "CEFR75.uz marking guide v1" },
      is_final: final,
    });
    if (error) redirect(`${back}?error=save`);
  }

  if (final) {
    await applyMarks(a.id, profile.id);
    await admin.from("audit_log").insert({
      actor_id: profile.id,
      action: a.status === "marked" ? "mock.remark" : "mock.mark",
      entity: "exam_attempts",
      entity_id: a.id,
      details: { student_id: a.student_id, marks: Object.fromEntries(rows.map((r) => [`${r.kind}:${r.part}`, r.mark])) },
    });
  }
  revalidatePath(`/${l}/teacher/marking`);
  redirect(final ? `/${l}/teacher/marking?done=1` : `${back}?saved=1`);
}

/** Marks for a Writing or Speaking practice submission (same rules as the mock: draft or final). */
export async function savePracticeMarks(lang: string, id: string, fd: FormData) {
  const l = loc(lang);
  const profile = await getSessionProfile();
  if (!profile || !z.uuid().safeParse(id).success) redirect(`/${l}/teacher/marking`);
  const p = await getPractice(profile, id, "marker");
  if (!p) redirect(`/${l}/teacher/marking?error=access`);
  const final = fd.get("intent") === "final" || p.status === "marked";
  const back = `/${l}/teacher/marking/practice/${id}`;
  const tasks = ((p.writing?.tasks ?? p.speaking?.tasks ?? []) as { id: string; part: string; max_mark: number }[]).filter((x) => p.parts.includes(x.part));
  const read = (key: string) => {
    const raw = String(fd.get(key) ?? "").trim().replace(",", ".");
    return raw === "" ? null : Number(raw);
  };
  const rows = tasks.map((x) => ({ task: x, mark: read(`m:${x.id}`), comments: String(fd.get(`c:${x.id}`) ?? "").trim().slice(0, 3000) }));
  if (rows.some((r) => r.mark !== null && !validMark(r.mark, r.task.max_mark))) redirect(`${back}?error=mark`);
  if (final && rows.some((r) => r.mark === null)) redirect(`${back}?error=missing`);

  const admin = createAdminClient();
  for (const r of rows) {
    if (r.mark === null) continue;
    let submissionId: string | null = null;
    if (p.skill === "writing") {
      submissionId = p.texts[r.task.id]?.id ?? null;
      if (!submissionId) {
        const { data } = await admin
          .from("writing_submissions")
          .insert({ student_id: p.student_id, writing_task_id: r.task.id, practice_id: id, body: "", word_count: 0, status: "submitted", submitted_at: new Date().toISOString() })
          .select("id")
          .single();
        submissionId = data?.id ?? null;
        if (!submissionId) redirect(`${back}?error=save`);
      }
    }
    const del = admin.from("assessments").delete().eq("practice_id", id).eq("assessor_type", "teacher");
    await (submissionId ? del.eq("writing_submission_id", submissionId) : del.eq("speaking_task_id", r.task.id));
    const { error } = await admin.from("assessments").insert({
      student_id: p.student_id,
      practice_id: id,
      writing_submission_id: submissionId,
      speaking_task_id: submissionId ? null : r.task.id,
      assessor_type: "teacher",
      assessor_id: profile.id,
      mark: r.mark,
      comments: r.comments || null,
      criteria: { part: r.task.part, guide: "CEFR75.uz marking guide v1" },
      is_final: final,
    });
    if (error) redirect(`${back}?error=save`);
  }

  if (final) {
    const first = p.status !== "marked";
    const now = new Date().toISOString();
    await admin.from("practice_submissions").update({ status: "marked", marked_by: profile.id, marked_at: now }).eq("id", id);
    if (p.skill === "writing") await admin.from("writing_submissions").update({ status: "marked" }).eq("practice_id", id);
    if (first) {
      await admin.from("notifications").insert({ user_id: p.student_id, kind: "practice_marked", payload: { practice_id: id, skill: p.skill } });
      await admin.from("progress_events").insert({ student_id: p.student_id, event_type: "practice_marked", skill: p.skill, ref_id: id, data: { marks: Object.fromEntries(rows.map((r) => [r.task.part, r.mark])) } });
    }
    await admin.from("audit_log").insert({ actor_id: profile.id, action: first ? "practice.mark" : "practice.remark", entity: "practice_submissions", entity_id: id, details: { student_id: p.student_id, marks: Object.fromEntries(rows.map((r) => [r.task.part, r.mark])) } });
  }
  revalidatePath(`/${l}/teacher/marking`);
  redirect(final ? `/${l}/teacher/marking?done=1` : `${back}?saved=1`);
}
