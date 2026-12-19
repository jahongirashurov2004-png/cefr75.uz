import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import { signedUrl } from "@/modules/practice/queries";
import type { ItemKey } from "@/modules/practice/marking";
import type { PracticeGroup } from "@/modules/practice/types";
import { conversionV1, type ConversionPoints } from "./scoring";
import { currentSection, expireOverdue, MOCK_SKILLS, PARTS, scoreMock, type MockItem, type MockSkill, type MockState } from "./mock";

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
export async function loadSection(composition: Composition, skill: MockSkill): Promise<PracticeGroup[]> {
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
  const tables: Record<MockSkill, ConversionPoints> = { listening: conversionV1.listening, reading: conversionV1.reading };
  const versions: Record<string, number> = { listening: 1, reading: 1 };
  for (const t of data ?? []) {
    if (t.skill === "listening" || t.skill === "reading") {
      tables[t.skill as MockSkill] = t.points as ConversionPoints;
      versions[t.skill] = t.version;
    }
  }
  return { tables, versions };
}

/** Mark the whole attempt, store the result, close the attempt. Safe to call twice. */
export async function finalizeAttempt(attempt: AttemptRow): Promise<void> {
  const admin = createAdminClient();
  const { data: existing } = await admin.from("exam_results").select("id").eq("attempt_id", attempt.id).maybeSingle();
  if (existing) return;
  const skills = attempt.state.order;
  const groupIds = skills.flatMap((s) => PARTS[s].map((p) => attempt.composition[p]).filter(Boolean) as string[]);
  const [{ data: groups }, answers, { tables, versions }] = await Promise.all([
    admin.from("item_groups").select("id, skill, exam_part, items(id, task_type, item_keys(correct_option, accepted_answers, word_limit_rule))").in("id", groupIds),
    savedAnswers(attempt.id),
    activeTables(),
  ]);
  const items: MockItem[] = (groups ?? []).flatMap((g) =>
    (g.items ?? []).map((i) => ({
      id: i.id,
      skill: g.skill as MockSkill,
      part: g.exam_part ?? "",
      task_type: i.task_type,
      key: ((Array.isArray(i.item_keys) ? i.item_keys[0] : i.item_keys) ?? undefined) as ItemKey | undefined,
    })),
  );
  const score = scoreMock(skills, items, answers, tables);

  // Store per-item marks (rows only for answered items exist; unanswered items count as wrong).
  const marked = Object.keys(answers).filter((id) => id in score.perItem);
  for (let i = 0; i < marked.length; i += 100) {
    await Promise.all(
      marked.slice(i, i + 100).map((id) => admin.from("attempt_responses").update({ is_correct: score.perItem[id], score: score.perItem[id] ? 1 : 0 }).eq("attempt_id", attempt.id).eq("item_id", id)),
    );
  }
  const { error } = await admin.from("exam_results").insert({
    attempt_id: attempt.id,
    student_id: attempt.student_id,
    listening_score: score.skills.listening?.scaled ?? null,
    reading_score: score.skills.reading?.scaled ?? null,
    average_score: score.average,
    estimated_level: score.level,
    conversion_versions: Object.fromEntries(skills.map((s) => [s, versions[s]])),
    breakdown: { sections: skills, raw: score.skills, parts: score.parts, types: score.types, mode: attempt.mode },
  });
  if (error && !error.message.includes("duplicate")) throw new Error(error.message);
  await admin.from("exam_attempts").update({ status: "marked", submitted_at: new Date().toISOString(), current_section: null }).eq("id", attempt.id);
  await admin.from("progress_events").insert({
    student_id: attempt.student_id,
    event_type: "mock_completed",
    ref_id: attempt.id,
    correct: Object.values(score.skills).reduce((n, s) => n + s!.raw, 0),
    total: Object.values(score.skills).reduce((n, s) => n + s!.max, 0),
    data: { average: score.average, level: score.level },
  });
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

export type MyMockRow = { id: string; form_id: string; title: string; started_at: string; status: string; mode: string; sections: MockSkill[]; result: { listening: number | null; reading: number | null; average: number; level: string } | null };

/** A student's mock attempts with results. Row-Level Security: self, their teachers, admins. */
export async function listMockAttempts(studentId: string): Promise<MyMockRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exam_attempts")
    .select("id, form_id, started_at, status, mode, section_deadlines, form:exam_forms(title), result:exam_results(listening_score, reading_score, average_score, estimated_level)")
    .eq("student_id", studentId)
    .order("started_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((a) => {
    const form = (Array.isArray(a.form) ? a.form[0] : a.form) as { title: string } | null;
    const r = (Array.isArray(a.result) ? a.result[0] : a.result) as { listening_score: number | null; reading_score: number | null; average_score: number; estimated_level: string } | null;
    return {
      id: a.id,
      form_id: a.form_id,
      title: form?.title ?? "",
      started_at: a.started_at,
      status: a.status,
      mode: a.mode,
      sections: ((a.section_deadlines as MockState)?.order ?? []) as MockSkill[],
      result: r ? { listening: r.listening_score === null ? null : Number(r.listening_score), reading: r.reading_score === null ? null : Number(r.reading_score), average: Number(r.average_score), level: r.estimated_level } : null,
    };
  });
}

/** The server's clock, handed to the browser so the countdown does not depend on the device's clock. */
export const serverNow = () => Date.now();
