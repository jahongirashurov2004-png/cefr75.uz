import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import type { ItemKey } from "@/modules/practice/marking";
import { questionResults, studentResults, type Attempt, type QuestionResult, type ReportItem, type StudentResult } from "./analytics";

type ContentRef = { kind?: string; id?: string };
const setIdOf = (ref: unknown) => ((ref as ContentRef | null)?.kind === "item_group" ? ((ref as ContentRef).id ?? null) : null);

export type AssignmentRow = {
  id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  created_at: string;
  group: { id: string; name: string };
  set: { id: string; exam_part: string; skill: string } | null;
  students: number;
  done: number;
};

async function attemptsFor(setIds: string[], studentIds: string[]): Promise<(Attempt & { item_group_id: string })[]> {
  if (!setIds.length || !studentIds.length) return [];
  // Read on the server after the caller's ownership is checked (attempt rows are private to each student).
  const admin = createAdminClient();
  const { data } = await admin
    .from("exercise_attempts")
    .select("student_id, item_group_id, answers, score, max_score, completed_at")
    .in("item_group_id", setIds)
    .in("student_id", studentIds)
    .not("completed_at", "is", null);
  return (data ?? []).map((a) => ({ ...a, score: Number(a.score ?? 0), max_score: Number(a.max_score ?? 0), answers: (a.answers ?? {}) as Attempt["answers"] })) as (Attempt & { item_group_id: string })[];
}

/** The teacher's own assignments, newest first, with how many students have done each. */
export async function listTeacherAssignments(profile: Profile): Promise<AssignmentRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("assignments")
    .select("id, title, instructions, due_at, created_at, content_ref, group:groups(id, name)")
    .eq("teacher_id", profile.id)
    .order("created_at", { ascending: false });
  if (error) console.error("listTeacherAssignments failed:", error.message);
  const rows = data ?? [];
  const groupIds = [...new Set(rows.map((r) => (Array.isArray(r.group) ? r.group[0] : r.group)?.id).filter(Boolean))] as string[];
  const { data: members } = groupIds.length
    ? await supabase.from("group_members").select("group_id, student_id").in("group_id", groupIds)
    : { data: [] as { group_id: string; student_id: string }[] };
  const setIds = [...new Set(rows.map((r) => setIdOf(r.content_ref)).filter(Boolean))] as string[];
  const admin = createAdminClient();
  const { data: sets } = setIds.length ? await admin.from("item_groups").select("id, exam_part, skill").in("id", setIds) : { data: [] };
  const attempts = await attemptsFor(setIds, [...new Set((members ?? []).map((m) => m.student_id))]);

  return rows.map((r) => {
    const group = (Array.isArray(r.group) ? r.group[0] : r.group) as { id: string; name: string };
    const setId = setIdOf(r.content_ref);
    const studentIds = (members ?? []).filter((m) => m.group_id === group?.id).map((m) => m.student_id);
    const since = new Date(r.created_at).getTime();
    const done = new Set(attempts.filter((a) => a.item_group_id === setId && studentIds.includes(a.student_id) && new Date(a.completed_at).getTime() >= since).map((a) => a.student_id)).size;
    return {
      id: r.id,
      title: r.title,
      instructions: r.instructions,
      due_at: r.due_at,
      created_at: r.created_at,
      group,
      set: (sets ?? []).find((s) => s.id === setId) ?? null,
      students: studentIds.length,
      done,
    };
  });
}

export type AssignmentReport = {
  assignment: AssignmentRow;
  students: (StudentResult & { name: string })[];
  questions: QuestionResult[];
  max: number;
  average: number | null;
};

/** Full results for one assignment. Only its teacher (or a platform admin) may open it. */
export async function getAssignmentReport(profile: Profile, id: string): Promise<AssignmentReport | null> {
  const supabase = await createClient();
  let q = supabase.from("assignments").select("id, teacher_id").eq("id", id);
  if (profile.role !== "platform_admin") q = q.eq("teacher_id", profile.id);
  const { data: own } = await q.maybeSingle();
  if (!own) return null;
  const owner = own.teacher_id === profile.id ? profile : ({ ...profile, id: own.teacher_id } as Profile);
  const row = (await listTeacherAssignments(owner)).find((a) => a.id === id);
  if (!row || !row.set) return null;

  const admin = createAdminClient();
  const [{ data: members }, { data: items }] = await Promise.all([
    admin.from("group_members").select("student_id, student:profiles!group_members_student_id_fkey(full_name, email)").eq("group_id", row.group.id),
    admin.from("items").select("id, number, task_type, stem, options, item_keys(correct_option, accepted_answers, word_limit_rule)").eq("group_id", row.set.id).order("number"),
  ]);
  const people = (members ?? []).map((m) => {
    const s = (Array.isArray(m.student) ? m.student[0] : m.student) as { full_name: string | null; email: string | null } | null;
    return { id: m.student_id as string, name: s?.full_name || s?.email || "—" };
  });
  const keys: Record<string, ItemKey> = {};
  const reportItems: ReportItem[] = (items ?? []).map((i) => {
    const k = (Array.isArray(i.item_keys) ? i.item_keys[0] : i.item_keys) as ItemKey | null;
    if (k) keys[i.id] = k;
    return { id: i.id, number: i.number, task_type: i.task_type, stem: i.stem, options: i.options as ReportItem["options"] };
  });

  const attempts = await attemptsFor([row.set.id], people.map((p) => p.id));
  const results = studentResults(people.map((p) => p.id), attempts, row.created_at, row.due_at);
  const firsts = results.map((r) => r.first).filter(Boolean) as Attempt[];
  const max = reportItems.length;
  return {
    assignment: row,
    students: results.map((r) => ({ ...r, name: people.find((p) => p.id === r.student_id)!.name })).sort((a, b) => a.name.localeCompare(b.name)),
    questions: questionResults(reportItems, keys, firsts),
    max,
    average: firsts.length ? firsts.reduce((s, a) => s + a.score, 0) / firsts.length : null,
  };
}

export type StudentAssignment = {
  id: string;
  title: string;
  instructions: string | null;
  due_at: string | null;
  group_name: string;
  set_id: string | null;
  done: { score: number; max: number } | null;
  overdue: boolean;
};

/** Assignments for the student's groups, open ones first. */
export async function listStudentAssignments(profile: Profile): Promise<StudentAssignment[]> {
  const supabase = await createClient(); // RLS: only assignments of the student's own groups
  const { data } = await supabase
    .from("assignments")
    .select("id, title, instructions, due_at, created_at, content_ref, group:groups(name)")
    .order("due_at", { ascending: true, nullsFirst: false });
  const rows = data ?? [];
  const setIds = [...new Set(rows.map((r) => setIdOf(r.content_ref)).filter(Boolean))] as string[];
  const { data: mine } = setIds.length
    ? await supabase.from("exercise_attempts").select("item_group_id, score, max_score, completed_at").eq("student_id", profile.id).in("item_group_id", setIds).not("completed_at", "is", null)
    : { data: [] };
  return rows
    .map((r) => {
      const setId = setIdOf(r.content_ref);
      const since = new Date(r.created_at).getTime();
      const first = (mine ?? [])
        .filter((a) => a.item_group_id === setId && new Date(a.completed_at!).getTime() >= since)
        .sort((a, b) => a.completed_at!.localeCompare(b.completed_at!))[0];
      const group = (Array.isArray(r.group) ? r.group[0] : r.group) as { name: string } | null;
      return {
        id: r.id,
        title: r.title,
        instructions: r.instructions,
        due_at: r.due_at,
        group_name: group?.name ?? "",
        set_id: setId,
        done: first ? { score: Number(first.score ?? 0), max: Number(first.max_score ?? 0) } : null,
        overdue: !first && !!r.due_at && new Date(r.due_at).getTime() < Date.now(),
      };
    })
    .sort((a, b) => Number(!!a.done) - Number(!!b.done));
}
