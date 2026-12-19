import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import { signedUrl } from "@/modules/practice/queries";
import type { ItemKey } from "@/modules/practice/marking";
import type { PracticeGroup } from "@/modules/practice/types";
import { conversionV1, type ConversionPoints } from "./scoring";
import {
  currentSection,
  expireOverdue,
  isObjective,
  MOCK_SKILLS,
  overall,
  PARTS,
  scoreMarked,
  scoreMock,
  type MarkedSkill,
  type MockItem,
  type MockSkill,
  type MockState,
  type ObjectiveSkill,
} from "./mock";

export type Composition = Partial<Record<string, string>>;
export type AttemptRow = {
  id: string;
  student_id: string;
  form_id: string;
  mode: "exam" | "practice";
  status: "in_progress" | "submitted" | "expired" | "marked";
  state: MockState;
  composition: Composition;
  form_title: string;
};

/** Which sections a form can offer: a section needs a set for every one of its official parts. */
export function sectionsOf(composition: Composition): MockSkill[] {
  return MOCK_SKILLS.filter((s) => PARTS[s].every((p) => !!composition[p]));
}

export const RECORDINGS_BUCKET = "recordings";

/** The caller's OWN attempt (teachers may view results, but only the student takes the exam). */
export async function getOwnAttempt(profile: Profile, id: string): Promise<AttemptRow | null> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("exam_attempts")
    .select("id, student_id, form_id, mode, status, section_deadlines, form:exam_forms(title, composition)")
    .eq("id", id)
    .maybeSingle();
  if (!data || data.student_id !== profile.id) return null;
  const form = (Array.isArray(data.form) ? data.form[0] : data.form) as { title: string; composition: Composition } | null;
  return {
    id: data.id,
    student_id: data.student_id,
    form_id: data.form_id,
    mode: data.mode,
    status: data.status,
    state: data.section_deadlines as MockState,
    composition: form?.composition ?? {},
    form_title: form?.title ?? "",
  };
}

export async function saveState(id: string, state: MockState) {
  await createAdminClient().from("exam_attempts").update({ section_deadlines: state, current_section: currentSection(state) }).eq("id", id);
}

/** Groups (texts, questions, media) of one section, in part order. NEVER includes keys, explanations or transcripts. */
export async function loadSection(composition: Composition, skill: ObjectiveSkill): Promise<PracticeGroup[]> {
  const ids = PARTS[skill].map((p) => composition[p]).filter(Boolean) as string[];
  const admin = createAdminClient();
  const { data } = await admin
    .from("item_groups")
    .select("id, skill, exam_part, level, title, instructions, stimulus, audio_asset_id, image_asset_id, play_count, items(id, number, task_type, stem, options)")
    .in("id", ids);
  const groups = await Promise.all(
    (data ?? []).map(async (g) => ({
      id: g.id,
      skill: g.skill as "reading" | "listening",
      exam_part: g.exam_part ?? "",
      level: g.level,
      title: g.title,
      instructions: g.instructions,
      stimulus: g.stimulus ?? {},
      transcript: null,
      audio_url: await signedUrl(g.audio_asset_id),
      image_url: await signedUrl(g.image_asset_id),
      play_count: g.play_count,
      items: [...(g.items ?? [])].sort((a, b) => a.number - b.number) as PracticeGroup["items"],
    })),
  );
  return PARTS[skill].flatMap((p) => groups.filter((g) => g.exam_part === p));
}

export async function savedAnswers(attemptId: string): Promise<Record<string, string>> {
  const { data } = await createAdminClient().from("attempt_responses").select("item_id, answer").eq("attempt_id", attemptId);
  return Object.fromEntries((data ?? []).map((r) => [r.item_id, r.answer ?? ""]));
}

export async function playsUsed(attemptId: string): Promise<Record<string, number>> {
  const { data } = await createAdminClient().from("audio_play_log").select("group_id").eq("attempt_id", attemptId);
  const out: Record<string, number> = {};
  for (const r of data ?? []) out[r.group_id] = (out[r.group_id] ?? 0) + 1;
  return out;
}

async function activeTables(): Promise<{ tables: Record<MockSkill, ConversionPoints>; versions: Record<string, number> }> {
  const { data } = await createAdminClient().from("score_conversion_tables").select("skill, version, points").eq("is_active", true);
  const tables: Record<MockSkill, ConversionPoints> = { ...conversionV1 };
  const versions: Record<string, number> = { listening: 1, reading: 1, writing: 1, speaking: 1 };
  for (const t of data ?? []) {
    if ((MOCK_SKILLS as readonly string[]).includes(t.skill)) {
      tables[t.skill as MockSkill] = t.points as ConversionPoints;
      versions[t.skill] = t.version;
    }
  }
  return { tables, versions };
}

// ------------------------------------------------------------------------------------------------
// Writing and Speaking content (no marks or model answers exist, so nothing secret is sent)
// ------------------------------------------------------------------------------------------------

export type WritingTaskView = { id: string; part: "1.1" | "1.2" | "2"; instructions: string; min_words: number | null; max_words: number | null; register: string | null; max_mark: number };
export type WritingSetView = { id: string; title: string; context: string | null; input_text: string | null; action_points: string[]; discussion_question: string | null; tasks: WritingTaskView[] };

export async function loadWriting(setId: string): Promise<WritingSetView | null> {
  const { data } = await createAdminClient()
    .from("writing_sets")
    .select("id, title, context, input_text, action_points, discussion_question, tasks:writing_tasks(id, part, instructions, min_words, max_words, register, max_mark)")
    .eq("id", setId)
    .maybeSingle();
  if (!data) return null;
  const order = ["1.1", "1.2", "2"];
  return {
    ...data,
    action_points: data.action_points ?? [],
    tasks: [...(data.tasks ?? [])].map((t) => ({ ...t, max_mark: Number(t.max_mark) })).sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part)) as WritingTaskView[],
  };
}

export type SpeakingQuestionView = { text: string; audio_url: string | null; speak_seconds: number };
export type SpeakingTaskView = {
  id: string;
  part: "1.1" | "1.2" | "2" | "3";
  /** Part 2 and Part 3: the questions are shown together and answered in ONE recording. */
  together: boolean;
  questions: SpeakingQuestionView[];
  images: string[];
  for_against: { statement: string; for: string[]; against: string[] } | null;
  prep_seconds: number;
  /** One recording per question, or one for the whole part. */
  recordings: { index: number; seconds: number }[];
  intro_audio_url: string | null;
  max_mark: number;
};
export type SpeakingSetView = { id: string; title: string; tasks: SpeakingTaskView[] };

type RawQuestion = { text: string; audio_asset_id?: string | null; speak_seconds?: number };

export async function loadSpeaking(setId: string): Promise<SpeakingSetView | null> {
  const { data } = await createAdminClient()
    .from("speaking_sets")
    .select("id, title, tasks:speaking_tasks(id, part, questions, image_asset_ids, for_against, prep_seconds, max_mark)")
    .eq("id", setId)
    .maybeSingle();
  if (!data) return null;
  const order = ["1.1", "1.2", "2", "3"];
  const tasks = await Promise.all(
    [...(data.tasks ?? [])]
      .sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part))
      .map(async (t) => {
        const raw = (t.questions ?? {}) as { items?: RawQuestion[]; total_seconds?: number; intro_audio_asset_id?: string | null } | RawQuestion[];
        const list = Array.isArray(raw) ? raw : (raw.items ?? []);
        const together = t.part === "2" || t.part === "3";
        const questions = await Promise.all(list.map(async (q) => ({ text: q.text, audio_url: await signedUrl(q.audio_asset_id ?? null), speak_seconds: q.speak_seconds ?? 30 })));
        const total = !Array.isArray(raw) && raw.total_seconds ? raw.total_seconds : 120;
        return {
          id: t.id,
          part: t.part,
          together,
          questions,
          images: (await Promise.all((t.image_asset_ids ?? []).map((id: string) => signedUrl(id)))).filter(Boolean) as string[],
          for_against: t.for_against ?? null,
          prep_seconds: t.prep_seconds ?? 0,
          recordings: together ? [{ index: 0, seconds: total }] : questions.map((q, i) => ({ index: i, seconds: q.speak_seconds })),
          intro_audio_url: Array.isArray(raw) ? null : await signedUrl(raw.intro_audio_asset_id ?? null),
          max_mark: Number(t.max_mark),
        } as SpeakingTaskView;
      }),
  );
  return { id: data.id, title: data.title, tasks };
}

/** The student's saved texts for this attempt, by writing task. */
export async function savedWriting(attemptId: string): Promise<Record<string, string>> {
  const { data } = await createAdminClient().from("writing_submissions").select("writing_task_id, body").eq("attempt_id", attemptId);
  return Object.fromEntries((data ?? []).map((r) => [r.writing_task_id, r.body ?? ""]));
}

/** Questions already recorded in this attempt ("taskId:index"). */
export async function recordedQuestions(attemptId: string): Promise<string[]> {
  const { data } = await createAdminClient().from("speaking_recordings").select("speaking_task_id, question_index").eq("attempt_id", attemptId);
  return (data ?? []).map((r) => `${r.speaking_task_id}:${r.question_index}`);
}

/**
 * Work of the marked sections, with final marks (if any). Used by the marker and by the result page.
 * Recording links are short-lived signed URLs.
 */
export async function markedWork(attempt: { id: string; composition: Composition; sections: MockSkill[] }) {
  const admin = createAdminClient();
  const wSet = attempt.sections.includes("writing") && attempt.composition.W ? await loadWriting(attempt.composition.W) : null;
  const sSet = attempt.sections.includes("speaking") && attempt.composition.S ? await loadSpeaking(attempt.composition.S) : null;
  const [{ data: subs }, { data: recs }, { data: marks }] = await Promise.all([
    admin.from("writing_submissions").select("id, writing_task_id, body, word_count, submitted_at").eq("attempt_id", attempt.id),
    admin.from("speaking_recordings").select("speaking_task_id, question_index, storage_path, duration_seconds").eq("attempt_id", attempt.id),
    admin.from("assessments").select("writing_submission_id, speaking_task_id, mark, comments, criteria, is_final, assessor_id").eq("attempt_id", attempt.id).eq("assessor_type", "teacher"),
  ]);
  const writing = wSet
    ? wSet.tasks.map((t) => {
        const sub = (subs ?? []).find((s) => s.writing_task_id === t.id) ?? null;
        const m = sub ? (marks ?? []).find((a) => a.writing_submission_id === sub.id) : undefined;
        return { task: t, submission: sub, mark: m ? Number(m.mark) : null, comments: m?.comments ?? null, final: !!m?.is_final };
      })
    : [];
  const speaking = sSet
    ? await Promise.all(
        sSet.tasks.map(async (t) => {
          const mine = (recs ?? []).filter((r) => r.speaking_task_id === t.id).sort((a, b) => a.question_index - b.question_index);
          const audio = await Promise.all(
            mine.map(async (r) => ({
              index: r.question_index,
              seconds: r.duration_seconds === null ? null : Number(r.duration_seconds),
              url: (await admin.storage.from(RECORDINGS_BUCKET).createSignedUrl(r.storage_path, 60 * 60 * 3)).data?.signedUrl ?? null,
            })),
          );
          const m = (marks ?? []).find((a) => a.speaking_task_id === t.id);
          return { task: t, audio, mark: m ? Number(m.mark) : null, comments: m?.comments ?? null, final: !!m?.is_final };
        }),
      )
    : [];
  return { writingSet: wSet, speakingSet: sSet, writing, speaking };
}

/**
 * All sections are done: mark Listening and Reading, store the result, and close the attempt.
 * Writing and Speaking wait for a marker (status "submitted"); their scores are added by applyMarks.
 * Safe to call twice.
 */
export async function finalizeAttempt(attempt: AttemptRow): Promise<void> {
  const admin = createAdminClient();
  const { data: existing } = await admin.from("exam_results").select("id").eq("attempt_id", attempt.id).maybeSingle();
  if (existing) return;
  const taken = attempt.state.order;
  const objective = taken.filter(isObjective);
  const marked = taken.filter((s): s is MarkedSkill => !isObjective(s));
  const groupIds = objective.flatMap((s) => PARTS[s].map((p) => attempt.composition[p]).filter(Boolean) as string[]);
  const [{ data: groups }, answers, { tables, versions }] = await Promise.all([
    groupIds.length
      ? admin.from("item_groups").select("id, skill, exam_part, items(id, task_type, item_keys(correct_option, accepted_answers, word_limit_rule))").in("id", groupIds)
      : Promise.resolve({ data: [] as never[] }),
    savedAnswers(attempt.id),
    activeTables(),
  ]);
  const items: MockItem[] = (groups ?? []).flatMap((g: { skill: string; exam_part: string | null; items: { id: string; task_type: MockItem["task_type"]; item_keys: unknown }[] }) =>
    (g.items ?? []).map((i) => ({
      id: i.id,
      skill: g.skill as ObjectiveSkill,
      part: g.exam_part ?? "",
      task_type: i.task_type,
      key: ((Array.isArray(i.item_keys) ? i.item_keys[0] : i.item_keys) ?? undefined) as ItemKey | undefined,
    })),
  );
  const score = scoreMock(objective, items, answers, tables);

  // Store per-item marks (rows only for answered items exist; unanswered items count as wrong).
  const markedIds = Object.keys(answers).filter((id) => id in score.perItem);
  for (let i = 0; i < markedIds.length; i += 100) {
    await Promise.all(
      markedIds.slice(i, i + 100).map((id) => admin.from("attempt_responses").update({ is_correct: score.perItem[id], score: score.perItem[id] ? 1 : 0 }).eq("attempt_id", attempt.id).eq("item_id", id)),
    );
  }
  const now = new Date().toISOString();
  if (marked.includes("writing")) {
    await admin.from("writing_submissions").update({ status: "submitted", submitted_at: now }).eq("attempt_id", attempt.id).eq("status", "draft");
  }
  const res = overall({ listening: score.skills.listening?.scaled, reading: score.skills.reading?.scaled }, taken);
  const { error } = await admin.from("exam_results").insert({
    attempt_id: attempt.id,
    student_id: attempt.student_id,
    listening_score: score.skills.listening?.scaled ?? null,
    reading_score: score.skills.reading?.scaled ?? null,
    average_score: res.average,
    estimated_level: res.level,
    conversion_versions: Object.fromEntries(taken.map((s) => [s, versions[s]])),
    breakdown: { sections: taken, raw: score.skills, parts: score.parts, types: score.types, mode: attempt.mode, pending: res.pending },
  });
  if (error && !error.message.includes("duplicate")) throw new Error(error.message);
  await admin.from("exam_attempts").update({ status: marked.length ? "submitted" : "marked", submitted_at: now, current_section: null }).eq("id", attempt.id);
  await admin.from("progress_events").insert({
    student_id: attempt.student_id,
    event_type: "mock_completed",
    ref_id: attempt.id,
    correct: Object.values(score.skills).reduce((n, s) => n + s!.raw, 0),
    total: Object.values(score.skills).reduce((n, s) => n + s!.max, 0),
    data: { average: res.average, level: res.level, pending: res.pending },
  });
}

/**
 * Recompute Writing and Speaking from the FINAL teacher marks and update the result.
 * When nothing is pending any more, the attempt becomes "marked" and the student is notified.
 */
export async function applyMarks(attemptId: string, markerId: string): Promise<{ complete: boolean }> {
  const admin = createAdminClient();
  const [{ data: att }, { data: result }, { tables, versions }] = await Promise.all([
    admin.from("exam_attempts").select("id, student_id, status, section_deadlines, form:exam_forms(composition)").eq("id", attemptId).single(),
    admin.from("exam_results").select("id, listening_score, reading_score, breakdown, conversion_versions").eq("attempt_id", attemptId).single(),
    activeTables(),
  ]);
  if (!att || !result) return { complete: false };
  const taken = ((att.section_deadlines as MockState).order ?? []) as MockSkill[];
  const form = (Array.isArray(att.form) ? att.form[0] : att.form) as { composition: Composition } | null;
  const work = await markedWork({ id: attemptId, composition: form?.composition ?? {}, sections: taken });
  const finals = (rows: { task: { part: string }; mark: number | null; final: boolean }[]) =>
    Object.fromEntries(rows.filter((r) => r.final && r.mark !== null).map((r) => [r.task.part, r.mark!]));
  const wMarks = finals(work.writing);
  const sMarks = finals(work.speaking);
  const w = taken.includes("writing") ? scoreMarked(wMarks, work.writing.map((r) => r.task.part), tables.writing) : null;
  const sp = taken.includes("speaking") ? scoreMarked(sMarks, work.speaking.map((r) => r.task.part), tables.speaking) : null;
  const scores: Partial<Record<MockSkill, number | null>> = {
    listening: result.listening_score === null ? undefined : Number(result.listening_score),
    reading: result.reading_score === null ? undefined : Number(result.reading_score),
    writing: w?.scaled ?? null,
    speaking: sp?.scaled ?? null,
  };
  const res = overall(scores, taken);
  const complete = res.pending.length === 0;
  const now = new Date().toISOString();
  await admin
    .from("exam_results")
    .update({
      writing_score: w?.scaled ?? null,
      speaking_score: sp?.scaled ?? null,
      average_score: res.average,
      estimated_level: res.level,
      conversion_versions: { ...((result.conversion_versions as object) ?? {}), ...(w ? { writing: versions.writing } : {}), ...(sp ? { speaking: versions.speaking } : {}) },
      breakdown: { ...((result.breakdown as object) ?? {}), pending: res.pending, marks: { writing: wMarks, speaking: sMarks }, markedRaw: { writing: w?.raw ?? null, speaking: sp?.raw ?? null } },
      marked_by: complete ? markerId : null,
      marked_at: complete ? now : null,
    })
    .eq("id", result.id);
  if (complete && att.status !== "marked") {
    await admin.from("exam_attempts").update({ status: "marked" }).eq("id", attemptId);
    await admin.from("writing_submissions").update({ status: "marked" }).eq("attempt_id", attemptId);
    await admin.from("notifications").insert({ user_id: att.student_id, kind: "mock_marked", payload: { attempt_id: attemptId, average: res.average, level: res.level } });
    await admin.from("progress_events").insert({ student_id: att.student_id, event_type: "mock_marked", ref_id: attemptId, data: { average: res.average, level: res.level } });
  }
  return { complete };
}

/**
 * Bring an attempt up to date: sections whose time ran out (e.g. the tab was closed) are finished
 * at their deadline; when nothing is left the attempt is marked. Returns the fresh attempt.
 */
export async function refreshAttempt(attempt: AttemptRow): Promise<AttemptRow> {
  if (attempt.status !== "in_progress") return attempt;
  const state = expireOverdue(attempt.state);
  if (state !== attempt.state) await saveState(attempt.id, state);
  const fresh = { ...attempt, state };
  if (!currentSection(state)) {
    await finalizeAttempt(fresh);
    return { ...fresh, status: "marked" };
  }
  return fresh;
}

/** Published mock forms (any signed-in user may take them). */
export async function listPublishedForms() {
  const supabase = await createClient();
  const { data } = await supabase.from("exam_forms").select("id, title, composition, created_at").eq("status", "published").order("created_at", { ascending: false });
  return (data ?? []).map((f) => ({ id: f.id, title: f.title, sections: sectionsOf(f.composition as Composition) })).filter((f) => f.sections.length);
}

export type MockResultScores = { listening: number | null; reading: number | null; writing: number | null; speaking: number | null; average: number | null; level: string | null };
export type MyMockRow = { id: string; form_id: string; title: string; started_at: string; status: string; mode: string; sections: MockSkill[]; result: MockResultScores | null };
const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));

/** A student's mock attempts with results. Row-Level Security: self, their teachers, admins. */
export async function listMockAttempts(studentId: string): Promise<MyMockRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exam_attempts")
    .select("id, form_id, started_at, status, mode, section_deadlines, form:exam_forms(title), result:exam_results(listening_score, reading_score, writing_score, speaking_score, average_score, estimated_level)")
    .eq("student_id", studentId)
    .order("started_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((a) => {
    const form = (Array.isArray(a.form) ? a.form[0] : a.form) as { title: string } | null;
    const r = (Array.isArray(a.result) ? a.result[0] : a.result) as Record<string, unknown> | null;
    return {
      id: a.id,
      form_id: a.form_id,
      title: form?.title ?? "",
      started_at: a.started_at,
      status: a.status,
      mode: a.mode,
      sections: ((a.section_deadlines as MockState)?.order ?? []) as MockSkill[],
      result: r
        ? { listening: num(r.listening_score), reading: num(r.reading_score), writing: num(r.writing_score), speaking: num(r.speaking_score), average: num(r.average_score), level: (r.estimated_level as string | null) ?? null }
        : null,
    };
  });
}

/** The server's clock, handed to the browser so the countdown does not depend on the device's clock. */
export const serverNow = () => Date.now();
