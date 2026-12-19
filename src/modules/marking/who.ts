import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

/** Who marks this student's Writing and Speaking: the teachers of their groups, or (no group) the CEFR75 team. */
export async function whoMarks(studentId: string): Promise<{ teachers: string[] }> {
  const admin = createAdminClient();
  const { data: m } = await admin.from("group_members").select("group_id").eq("student_id", studentId);
  if (!m?.length) return { teachers: [] };
  const { data: g } = await admin.from("groups").select("teacher_id").in("id", m.map((r) => r.group_id));
  const ids = [...new Set((g ?? []).map((r) => r.teacher_id))];
  if (!ids.length) return { teachers: [] };
  const { data: p } = await admin.from("profiles").select("full_name, status").in("id", ids);
  return { teachers: [...new Set((p ?? []).filter((x) => x.status === "active" && x.full_name).map((x) => x.full_name as string))] };
}
