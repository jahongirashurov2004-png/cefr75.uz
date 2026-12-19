"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";

const isTeacher = (role?: string) => role === "teacher" || role === "school_admin" || role === "platform_admin";

const schema = z.object({
  groupId: z.uuid(),
  setId: z.uuid(),
  due: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  note: z.string().max(1000),
});

/** Give a published practice set to one of the teacher's groups. */
export async function createAssignment(_: FormState, fd: FormData): Promise<FormState> {
  const lang: Locale = hasLocale(String(fd.get("lang"))) ? (String(fd.get("lang")) as Locale) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || !isTeacher(profile.role) || profile.status !== "active") return { error: "generic" };
  const parsed = schema.safeParse({ groupId: fd.get("groupId"), setId: fd.get("setId"), due: fd.get("due") ?? "", note: fd.get("note") ?? "" });
  if (!parsed.success) return { error: "required" };
  const { groupId, setId, due, note } = parsed.data;

  const supabase = await createClient();
  const [{ data: group }, { data: set }] = await Promise.all([
    supabase.from("groups").select("id").eq("id", groupId).eq("teacher_id", profile.id).maybeSingle(),
    supabase.from("item_groups").select("id, title, exam_part").eq("id", setId).eq("status", "published").eq("purpose", "practice").maybeSingle(),
  ]);
  if (!group || !set) return { error: "generic" };

  // Deadline = the end of the chosen day in Tashkent (UTC+5).
  const dueAt = due ? new Date(`${due}T23:59:00+05:00`).toISOString() : null;
  const { data: created, error } = await supabase // RLS: teacher_id must be the caller and the group theirs
    .from("assignments")
    .insert({
      teacher_id: profile.id,
      group_id: groupId,
      title: `${set.exam_part} · ${set.title ?? ""}`.trim(),
      instructions: note.trim() || null,
      content_ref: { kind: "item_group", id: setId },
      due_at: dueAt,
    })
    .select("id")
    .single();
  if (error || !created) {
    console.error("createAssignment failed:", error?.message);
    return { error: "generic" };
  }
  const { data: members } = await supabase.from("group_members").select("student_id").eq("group_id", groupId);
  if (members?.length) {
    await supabase.from("assignment_submissions").insert(members.map((m) => ({ assignment_id: created.id, student_id: m.student_id })));
  }
  revalidatePath(`/${lang}/teacher/assignments`);
  redirect(`/${lang}/teacher/assignments/${created.id}`);
}

export async function deleteAssignment(lang: string, id: string) {
  const loc: Locale = hasLocale(lang) ? lang : defaultLocale;
  const profile = await getSessionProfile();
  if (profile && isTeacher(profile.role) && z.uuid().safeParse(id).success) {
    const supabase = await createClient(); // RLS: only the assignment's own teacher (or an admin)
    await supabase.from("assignments").delete().eq("id", id);
  }
  revalidatePath(`/${loc}/teacher/assignments`);
  redirect(`/${loc}/teacher/assignments`);
}
