import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/modules/auth/session";
import { listTeacherAssignments, type AssignmentRow } from "@/modules/assignments/queries";
import { studentSummaries, typeStats, type AnswerEvent, type StudentSummary, type TypeStat } from "./stats";

export type TeacherInsights = {
  groups: number;
  students: number;
  activeWeek: number;
  summaries: StudentSummary[];
  classTypes: TypeStat[];
  deadlines: AssignmentRow[];
};

/** Everything on the teacher's dashboard. Row-Level Security limits it to students in the teacher's own groups. */
export async function getTeacherInsights(profile: Profile): Promise<TeacherInsights> {
  const supabase = await createClient();
  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, group_members(student:profiles!group_members_student_id_fkey(id, full_name, email))")
    .eq("teacher_id", profile.id);
  type M = { student: { id: string; full_name: string | null; email: string | null } | null };
  const seen = new Set<string>();
  const members = (groups ?? []).flatMap((g) =>
    ((g.group_members ?? []) as unknown as M[]).flatMap((m) => {
      if (!m.student || seen.has(m.student.id)) return [];
      seen.add(m.student.id);
      return [{ id: m.student.id, name: m.student.full_name || m.student.email || "—", group: g.name }];
    }),
  );
  const ids = members.map((m) => m.id);
  const now = Date.now();
  const since60 = new Date(now - 60 * 86_400_000).toISOString();
  const since30 = new Date(now - 30 * 86_400_000).toISOString();

  const [{ data: attempts }, { data: events }, assignments] = await Promise.all([
    ids.length
      ? supabase.from("exercise_attempts").select("student_id, score, max_score, completed_at").in("student_id", ids).gte("completed_at", since60).limit(5000)
      : Promise.resolve({ data: [] }),
    ids.length
      ? supabase.from("progress_events").select("task_type, correct, total").in("student_id", ids).eq("event_type", "item_answered").gte("created_at", since30).limit(20000)
      : Promise.resolve({ data: [] }),
    listTeacherAssignments(profile),
  ]);
  const rows = (attempts ?? []).map((a) => ({ student_id: a.student_id, score: Number(a.score ?? 0), max_score: Number(a.max_score ?? 0), completed_at: a.completed_at as string }));
  const weekAgo = now - 7 * 86_400_000;
  return {
    groups: groups?.length ?? 0,
    students: members.length,
    activeWeek: new Set(rows.filter((a) => new Date(a.completed_at).getTime() >= weekAgo).map((a) => a.student_id)).size,
    summaries: studentSummaries(members, rows, new Date(now)),
    classTypes: typeStats((events ?? []) as AnswerEvent[], 10),
    deadlines: assignments
      .filter((a) => !a.due_at || new Date(a.due_at).getTime() >= now)
      .sort((a, b) => (a.due_at ?? "9999").localeCompare(b.due_at ?? "9999"))
      .slice(0, 5),
  };
}
