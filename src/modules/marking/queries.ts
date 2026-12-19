import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import type { MockSkill, MockState } from "@/modules/exam/mock";
import { markedWork, type Composition } from "@/modules/exam/server";

/**
 * Who marks Writing and Speaking (decision, 19 Dec 2026):
 *   - a teacher marks the students in their own groups;
 *   - the platform admin marks students who have no teacher, and may mark anyone.
 */
export type MarkingScope = "mine" | "unassigned" | "all";

async function myStudentIds(teacherId: string): Promise<Set<string>> {
  const admin = createAdminClient();
  const { data: groups } = await admin.from("groups").select("id").eq("teacher_id", teacherId);
  const ids = (groups ?? []).map((g) => g.id);
  if (!ids.length) return new Set();
  const { data } = await admin.from("group_members").select("student_id").in("group_id", ids);
  return new Set((data ?? []).map((m) => m.student_id));
}

export async function canMark(profile: Profile, studentId: string): Promise<boolean> {
  if (profile.status !== "active") return false;
  if (profile.role === "platform_admin") return true;
  if (profile.role !== "teacher" && profile.role !== "school_admin") return false;
  return (await myStudentIds(profile.id)).has(studentId);
}

export type QueueRow = { id: string; student_id: string; student: string; title: string; submitted_at: string | null; sections: MockSkill[]; pending: MockSkill[]; teacherless: boolean };

/** Mock attempts waiting for Writing/Speaking marks that this person may mark. */
export async function listMarkingQueue(profile: Profile, scope: MarkingScope): Promise<QueueRow[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("exam_attempts")
    .select("id, student_id, submitted_at, section_deadlines, form:exam_forms(title), student:profiles!exam_attempts_student_id_fkey(full_name, email), result:exam_results(breakdown)")
    .eq("status", "submitted")
    .order("submitted_at", { ascending: true })
    .limit(300);
  const rows = data ?? [];
  const studentIds = [...new Set(rows.map((r) => r.student_id))];
  const { data: members } = studentIds.length ? await admin.from("group_members").select("student_id").in("student_id", studentIds) : { data: [] };
  const inGroup = new Set((members ?? []).map((m) => m.student_id));
  const mine = profile.role === "platform_admin" && scope !== "mine" ? null : await myStudentIds(profile.id);

  return rows
    .filter((r) => {
      if (profile.role !== "platform_admin") return mine!.has(r.student_id);
      if (scope === "mine") return mine!.has(r.student_id);
      if (scope === "unassigned") return !inGroup.has(r.student_id);
      return true;
    })
    .map((r) => {
      const form = (Array.isArray(r.form) ? r.form[0] : r.form) as { title: string } | null;
      const st = (Array.isArray(r.student) ? r.student[0] : r.student) as { full_name: string | null; email: string | null } | null;
      const res = (Array.isArray(r.result) ? r.result[0] : r.result) as { breakdown: { pending?: MockSkill[] } } | null;
      return {
        id: r.id,
        student_id: r.student_id,
        student: st?.full_name || st?.email || "—",
        title: form?.title ?? "",
        submitted_at: r.submitted_at,
        sections: ((r.section_deadlines as MockState)?.order ?? []) as MockSkill[],
        pending: res?.breakdown?.pending ?? [],
        teacherless: !inGroup.has(r.student_id),
      };
    });
}

/** Recently finished marking by this person (to reopen and correct). */
export async function listRecentlyMarked(profile: Profile) {
  const admin = createAdminClient();
  const { data } = await admin
    .from("exam_results")
    .select("attempt_id, marked_at, average_score, estimated_level, attempt:exam_attempts(form:exam_forms(title), student:profiles!exam_attempts_student_id_fkey(full_name, email))")
    .eq("marked_by", profile.id)
    .order("marked_at", { ascending: false })
    .limit(20);
  return (data ?? []).map((r) => {
    const a = (Array.isArray(r.attempt) ? r.attempt[0] : r.attempt) as { form: { title: string } | { title: string }[] | null; student: { full_name: string | null; email: string | null } | { full_name: string | null; email: string | null }[] | null } | null;
    const form = Array.isArray(a?.form) ? a?.form[0] : a?.form;
    const st = Array.isArray(a?.student) ? a?.student[0] : a?.student;
    return { id: r.attempt_id, marked_at: r.marked_at as string, average: r.average_score === null ? null : Number(r.average_score), level: r.estimated_level as string | null, title: form?.title ?? "", student: st?.full_name || st?.email || "—" };
  });
}

/** Everything the marker needs for one attempt, or null if this person may not mark it. */
export async function getMarkingAttempt(profile: Profile, attemptId: string) {
  const admin = createAdminClient();
  const { data: att } = await admin
    .from("exam_attempts")
    .select("id, student_id, status, mode, submitted_at, section_deadlines, form:exam_forms(title, composition), student:profiles!exam_attempts_student_id_fkey(full_name, email)")
    .eq("id", attemptId)
    .maybeSingle();
  if (!att || (att.status !== "submitted" && att.status !== "marked")) return null;
  if (!(await canMark(profile, att.student_id))) return null;
  const form = (Array.isArray(att.form) ? att.form[0] : att.form) as { title: string; composition: Composition } | null;
  const st = (Array.isArray(att.student) ? att.student[0] : att.student) as { full_name: string | null; email: string | null } | null;
  const sections = ((att.section_deadlines as MockState)?.order ?? []) as MockSkill[];
  const [work, { data: result }] = await Promise.all([
    markedWork({ id: att.id, composition: form?.composition ?? {}, sections }),
    admin.from("exam_results").select("listening_score, reading_score, writing_score, speaking_score, average_score, estimated_level, breakdown").eq("attempt_id", att.id).maybeSingle(),
  ]);
  return {
    id: att.id,
    student_id: att.student_id,
    student: st?.full_name || st?.email || "—",
    title: form?.title ?? "",
    status: att.status as "submitted" | "marked",
    mode: att.mode as string,
    submitted_at: att.submitted_at as string | null,
    sections,
    work,
    result,
  };
}

export type PracticeQueueRow = { id: string; student_id: string; student: string; title: string; skill: "writing" | "speaking"; parts: string[]; submitted_at: string | null; teacherless: boolean };

/** Writing and Speaking practice waiting for marks, with the same rules as the mock queue. */
export async function listPracticeQueue(profile: Profile, scope: MarkingScope): Promise<PracticeQueueRow[]> {
  const admin = createAdminClient();
  const { data } = await admin
    .from("practice_submissions")
    .select("id, student_id, skill, parts, submitted_at, w:writing_sets(title), s:speaking_sets(title), student:profiles!practice_submissions_student_id_fkey(full_name, email)")
    .eq("status", "submitted")
    .order("submitted_at", { ascending: true })
    .limit(300);
  const rows = data ?? [];
  const ids = [...new Set(rows.map((r) => r.student_id))];
  const { data: members } = ids.length ? await admin.from("group_members").select("student_id").in("student_id", ids) : { data: [] };
  const inGroup = new Set((members ?? []).map((m) => m.student_id));
  const mine = profile.role === "platform_admin" && scope !== "mine" ? null : await myStudentIds(profile.id);
  return rows
    .filter((r) => {
      if (profile.role !== "platform_admin") return mine!.has(r.student_id);
      if (scope === "mine") return mine!.has(r.student_id);
      if (scope === "unassigned") return !inGroup.has(r.student_id);
      return true;
    })
    .map((r) => {
      const w = (Array.isArray(r.w) ? r.w[0] : r.w) as { title: string } | null;
      const s = (Array.isArray(r.s) ? r.s[0] : r.s) as { title: string } | null;
      const st = (Array.isArray(r.student) ? r.student[0] : r.student) as { full_name: string | null; email: string | null } | null;
      return { id: r.id, student_id: r.student_id, student: st?.full_name || st?.email || "—", title: w?.title ?? s?.title ?? "", skill: r.skill as "writing" | "speaking", parts: r.parts, submitted_at: r.submitted_at, teacherless: !inGroup.has(r.student_id) };
    });
}

export async function listRecentlyMarkedPractice(profile: Profile) {
  const { data } = await createAdminClient()
    .from("practice_submissions")
    .select("id, skill, parts, marked_at, w:writing_sets(title), s:speaking_sets(title), student:profiles!practice_submissions_student_id_fkey(full_name, email)")
    .eq("marked_by", profile.id)
    .eq("status", "marked")
    .order("marked_at", { ascending: false })
    .limit(10);
  return (data ?? []).map((r) => {
    const w = (Array.isArray(r.w) ? r.w[0] : r.w) as { title: string } | null;
    const s = (Array.isArray(r.s) ? r.s[0] : r.s) as { title: string } | null;
    const st = (Array.isArray(r.student) ? r.student[0] : r.student) as { full_name: string | null; email: string | null } | null;
    return { id: r.id, skill: r.skill as "writing" | "speaking", parts: r.parts as string[], marked_at: r.marked_at as string, title: w?.title ?? s?.title ?? "", student: st?.full_name || st?.email || "—" };
  });
}
