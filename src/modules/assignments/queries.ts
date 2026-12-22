import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import type { ItemKey } from "@/modules/practice/marking";
import { questionResults, studentResults, type Attempt, type QuestionResult, type ReportItem, type StudentResult } from "./analytics";
import { completions, type Done } from "./completion";
import { homeworkHref, parseRef, type HomeworkRef } from "./kinds";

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
  ref: HomeworkRef | null;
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
  const targets = rows.flatMap((r) => {
    const ref = parseRef(r.content_ref);
    return ref ? [{ id: r.id, created_at: r.created_at, ref }] : [];
  });
  const doneBy = await completions(targets, [...new Set((members ?? []).map((m) => m.student_id))]);

  return rows.map((r) => {
    const group = (Array.isArray(r.group) ? r.group[0] : r.group) as { id: string; name: string };
    const setId = setIdOf(r.content_ref);
    const studentIds = (members ?? []).filter((m) => m.group_id === group?.id).map((m) => m.student_id);
    const finished = doneBy.get(r.id);
    const done = finished ? studentIds.filter((id) => finished.has(id)).length : 0;
    return {
      id: r.id,
      title: r.title,
      instructions: r.instructions,
      due_at: r.due_at,
      created_at: r.created_at,
      group,
      set: (sets ?? []).find((s) => s.id === setId) ?? null,
      ref: parseRef(r.content_ref),
      students: studentIds.length,
      done,
    };
  });
}

/** Report for Grammar, Vocabulary, Writing and Speaking homework: who has done it, when, and the result. */
export type SimpleReport = {
  assignment: AssignmentRow;
  students: { id: string; name: string; done: Done | null; late: boolean }[];
};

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
  return itemSetReport(row);
}

/** The teacher's report for one piece of homework of any kind (null if not theirs). */
export async function getHomeworkReport(profile: Profile, id: string): Promise<{ kind: "set"; report: AssignmentReport } | { kind: "simple"; report: SimpleReport } | null> {
  const supabase = await createClient();
  let q = supabase.from("assignments").select("id, teacher_id").eq("id", id);
  if (profile.role !== "platform_admin") q = q.eq("teacher_id", profile.id);
  const { data: own } = await q.maybeSingle();
  if (!own) return null;
  const owner = own.teacher_id === profile.id ? profile : ({ ...profile, id: own.teacher_id } as Profile);
  const row = (await listTeacherAssignments(owner)).find((a) => a.id === id);
  if (!row?.ref) return null;
  if (row.ref.kind === "item_group") return row.set ? { kind: "set", report: await itemSetReport(row) } : null;

  const { data: members } = await createAdminClient()
    .from("group_members").select("student_id, student:profiles!group_members_student_id_fkey(full_name, email)").eq("group_id", row.group.id);
  const people = (members ?? []).map((m) => {
    const s = (Array.isArray(m.student) ? m.student[0] : m.student) as { full_name: string | null; email: string | null } | null;
    return { id: m.student_id as string, name: s?.full_name || s?.email || "—" };
  });
  const done = (await completions([{ id: row.id, created_at: row.created_at, ref: row.ref }], people.map((p) => p.id))).get(row.id)!;
  return {
    kind: "simple",
    report: {
      assignment: row,
      students: people
        .map((p) => {
          const d = done.get(p.id) ?? null;
          return { id: p.id, name: p.name, done: d, late: !!d && !!row.due_at && d.at > row.due_at };
        })
        .sort((a, b) => a.name.localeCompare(b.name)),
    },
  };
}

async function itemSetReport(row: AssignmentRow): Promise<AssignmentReport> {
  if (!row.set) throw new Error("not an item set");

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
  /** Kept for item sets (older pages link by set id). */
  set_id: string | null;
  kind: HomeworkRef["kind"] | null;
  href: string | null;
  done: { score: number | null; max: number | null; marked?: boolean } | null;
  overdue: boolean;
};

const clock = () => Date.now();

/** Homework for the student's groups, open pieces first. */
export async function listStudentAssignments(profile: Profile, lang = "uz"): Promise<StudentAssignment[]> {
  const supabase = await createClient(); // RLS: only assignments of the student's own groups
  const { data } = await supabase
    .from("assignments")
    .select("id, title, instructions, due_at, created_at, content_ref, group:groups(name)")
    .order("due_at", { ascending: true, nullsFirst: false });
  const rows = data ?? [];
  const targets = rows.flatMap((r) => {
    const ref = parseRef(r.content_ref);
    return ref ? [{ id: r.id, created_at: r.created_at, ref }] : [];
  });
  const doneBy = await completions(targets, [profile.id]);
  const now = clock();
  return rows
    .map((r) => {
      const ref = parseRef(r.content_ref);
      const d = doneBy.get(r.id)?.get(profile.id) ?? null;
      const group = (Array.isArray(r.group) ? r.group[0] : r.group) as { name: string } | null;
      return {
        id: r.id,
        title: r.title,
        instructions: r.instructions,
        due_at: r.due_at,
        group_name: group?.name ?? "",
        set_id: ref?.kind === "item_group" ? ref.id : null,
        kind: ref?.kind ?? null,
        href: ref ? homeworkHref(lang, ref) : null,
        done: d ? { score: d.score, max: d.max, marked: d.marked } : null,
        overdue: !d && !!r.due_at && new Date(r.due_at).getTime() < now,
      };
    })
    .sort((a, b) => Number(!!a.done) - Number(!!b.done));
}
