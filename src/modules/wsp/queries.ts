import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import { canMark } from "@/modules/marking/queries";
import { loadSpeaking, loadWriting, RECORDINGS_BUCKET, type SpeakingSetView, type WritingSetView } from "@/modules/exam/server";
import { MAX_MARK, scoreMarked } from "@/modules/exam/mock";
import { conversionV1 } from "@/modules/exam/scoring";

export type PracticeSkill = "writing" | "speaking";
export const ALL_PARTS: Record<PracticeSkill, readonly string[]> = { writing: ["1.1", "1.2", "2"], speaking: ["1.1", "1.2", "2", "3"] };

/** Sets used in a published mock are kept out of practice, so mocks stay unseen. */
export async function mockSetIds(): Promise<{ W: Set<string>; S: Set<string> }> {
  const { data } = await createAdminClient().from("exam_forms").select("composition").in("status", ["published", "draft"]);
  const W = new Set<string>();
  const S = new Set<string>();
  for (const f of data ?? []) {
    const c = (f.composition ?? {}) as Record<string, string>;
    if (c.W) W.add(c.W);
    if (c.S) S.add(c.S);
  }
  return { W, S };
}

export type PracticeSetCard = { id: string; title: string; level: string | null; topic: string | null; parts: { part: string; detail: string }[] };

/** Published Writing or Speaking sets that are open for practice. */
export async function listPracticeSets(skill: PracticeSkill): Promise<PracticeSetCard[]> {
  const admin = createAdminClient();
  const mock = await mockSetIds();
  if (skill === "writing") {
    const { data } = await admin.from("writing_sets").select("id, title, level, tasks:writing_tasks(part, min_words, max_words)").eq("status", "published").order("created_at");
    return (data ?? [])
      .filter((s) => !mock.W.has(s.id) && (s.tasks ?? []).length === 3)
      .map((s) => ({
        id: s.id,
        title: s.title,
        level: s.level,
        topic: null,
        parts: ALL_PARTS.writing.map((p) => {
          const t = (s.tasks ?? []).find((x) => x.part === p);
          return { part: p, detail: t ? (t.min_words === t.max_words ? `~${t.max_words}` : `${t.min_words}–${t.max_words}`) : "" };
        }),
      }));
  }
  const { data } = await admin.from("speaking_sets").select("id, title, topic, tasks:speaking_tasks(part)").eq("status", "published").order("created_at");
  return (data ?? [])
    .filter((s) => !mock.S.has(s.id) && (s.tasks ?? []).length === 4)
    .map((s) => ({ id: s.id, title: s.title, level: null, topic: s.topic, parts: ALL_PARTS.speaking.map((p) => ({ part: p, detail: "" })) }));
}

export type MyPracticeRow = { id: string; skill: PracticeSkill; set_id: string; title: string; parts: string[]; status: "draft" | "submitted" | "marked"; created_at: string; submitted_at: string | null; marks: Record<string, number> };

export async function listMyPractice(studentId: string, skill: PracticeSkill): Promise<MyPracticeRow[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("practice_submissions")
    .select("id, skill, writing_set_id, speaking_set_id, parts, status, created_at, submitted_at, w:writing_sets(title), s:speaking_sets(title), marks:assessments(mark, is_final, writing_submission_id, speaking_task_id)")
    .eq("student_id", studentId)
    .eq("skill", skill)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data ?? []).map((r) => {
    const w = (Array.isArray(r.w) ? r.w[0] : r.w) as { title: string } | null;
    const s = (Array.isArray(r.s) ? r.s[0] : r.s) as { title: string } | null;
    const finals = ((r.marks ?? []) as { mark: number; is_final: boolean }[]).filter((m) => m.is_final);
    return {
      id: r.id,
      skill: r.skill as PracticeSkill,
      set_id: (r.writing_set_id ?? r.speaking_set_id) as string,
      title: w?.title ?? s?.title ?? "",
      parts: r.parts,
      status: r.status as MyPracticeRow["status"],
      created_at: r.created_at,
      submitted_at: r.submitted_at,
      marks: { total: finals.reduce((n, m) => n + Number(m.mark), 0), count: finals.length },
    };
  });
}

export type PracticeView = {
  id: string;
  student_id: string;
  student: string;
  skill: PracticeSkill;
  parts: string[];
  status: "draft" | "submitted" | "marked";
  submitted_at: string | null;
  marked_at: string | null;
  writing: WritingSetView | null;
  speaking: SpeakingSetView | null;
  texts: Record<string, { id: string; body: string; word_count: number }>;
  recordings: Record<string, { url: string | null; seconds: number | null }>; // "taskId:index"
  marks: Record<string, { mark: number | null; comments: string | null; final: boolean }>; // by task id
  estimate: { raw: number; max: number; scaled: number } | null;
};

/**
 * One practice submission. Who may open it: the student themself, or someone who may mark them.
 * The student sees marks only once marking is finished.
 */
export async function getPractice(profile: Profile, id: string, as: "student" | "marker"): Promise<PracticeView | null> {
  const admin = createAdminClient();
  const { data: p } = await admin
    .from("practice_submissions")
    .select("id, student_id, skill, writing_set_id, speaking_set_id, parts, status, submitted_at, marked_at, student:profiles!practice_submissions_student_id_fkey(full_name, email)")
    .eq("id", id)
    .maybeSingle();
  if (!p) return null;
  if (as === "student" ? p.student_id !== profile.id : !(p.status !== "draft" && (await canMark(profile, p.student_id)))) return null;
  const skill = p.skill as PracticeSkill;
  const [writing, speaking, { data: subs }, { data: recs }, { data: marks }] = await Promise.all([
    skill === "writing" ? loadWriting(p.writing_set_id!) : Promise.resolve(null),
    skill === "speaking" ? loadSpeaking(p.speaking_set_id!) : Promise.resolve(null),
    admin.from("writing_submissions").select("id, writing_task_id, body, word_count").eq("practice_id", id),
    admin.from("speaking_recordings").select("speaking_task_id, question_index, storage_path, duration_seconds").eq("practice_id", id),
    admin.from("assessments").select("writing_submission_id, speaking_task_id, mark, comments, is_final").eq("practice_id", id).eq("assessor_type", "teacher"),
  ]);
  const texts = Object.fromEntries((subs ?? []).map((s) => [s.writing_task_id, { id: s.id, body: s.body ?? "", word_count: s.word_count }]));
  const recordings: PracticeView["recordings"] = {};
  await Promise.all(
    (recs ?? []).map(async (r) => {
      const { data } = await admin.storage.from(RECORDINGS_BUCKET).createSignedUrl(r.storage_path, 60 * 60 * 3);
      recordings[`${r.speaking_task_id}:${r.question_index}`] = { url: data?.signedUrl ?? null, seconds: r.duration_seconds === null ? null : Number(r.duration_seconds) };
    }),
  );
  const showMarks = as === "marker" || p.status === "marked";
  const byTask: PracticeView["marks"] = {};
  if (showMarks) {
    for (const m of marks ?? []) {
      const taskId = m.speaking_task_id ?? (subs ?? []).find((s) => s.id === m.writing_submission_id)?.writing_task_id;
      if (taskId) byTask[taskId] = { mark: Number(m.mark), comments: m.comments, final: m.is_final };
    }
  }
  // An estimated 0–75 score only when the whole set was practised and marked.
  let estimate: PracticeView["estimate"] = null;
  const tasks = (writing?.tasks ?? speaking?.tasks ?? []) as { id: string; part: string }[];
  if (p.status === "marked" && p.parts.length === ALL_PARTS[skill].length) {
    const finals = Object.fromEntries(tasks.filter((t) => byTask[t.id]?.final).map((t) => [t.part, byTask[t.id].mark!]));
    const s = scoreMarked(finals, ALL_PARTS[skill], conversionV1[skill]);
    if (s) estimate = { ...s, max: Object.values(MAX_MARK[skill]).reduce((a, b) => a + b, 0) };
  }
  const st = (Array.isArray(p.student) ? p.student[0] : p.student) as { full_name: string | null; email: string | null } | null;
  return {
    id: p.id,
    student_id: p.student_id,
    student: st?.full_name || st?.email || "—",
    skill,
    parts: p.parts,
    status: p.status as PracticeView["status"],
    submitted_at: p.submitted_at,
    marked_at: p.marked_at,
    writing,
    speaking,
    texts,
    recordings,
    marks: byTask,
    estimate,
  };
}
