import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

// NOT a server action: only the practice submit (server side) may call this.
/**
 * Called by the practice submit: the first completed attempt at an assigned set marks the
 * student's assignment as submitted, with that first score. Later attempts never change it.
 */
export async function recordAssignmentProgress(studentId: string, setId: string, score: number) {
  const admin = createAdminClient();
  const { data: groups } = await admin.from("group_members").select("group_id").eq("student_id", studentId);
  const groupIds = (groups ?? []).map((g) => g.group_id);
  if (!groupIds.length) return;
  const { data: assignments } = await admin.from("assignments").select("id").in("group_id", groupIds).contains("content_ref", { kind: "item_group", id: setId });
  if (!assignments?.length) return;
  const { data: subs } = await admin
    .from("assignment_submissions")
    .select("assignment_id, status")
    .eq("student_id", studentId)
    .in("assignment_id", assignments.map((a) => a.id));
  const done = new Set((subs ?? []).filter((s) => s.status !== "assigned").map((s) => s.assignment_id));
  const now = new Date().toISOString();
  const rows = assignments
    .filter((a) => !done.has(a.id))
    .map((a) => ({ assignment_id: a.id, student_id: studentId, status: "submitted", mark: score, submitted_at: now }));
  if (rows.length) await admin.from("assignment_submissions").upsert(rows, { onConflict: "assignment_id,student_id" });
}
