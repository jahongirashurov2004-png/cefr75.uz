"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { hasLocale, defaultLocale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";

const LEVELS = ["A1", "A2", "B1", "B2", "C1"] as const;
const isTeacher = (role?: string) => role === "teacher" || role === "school_admin" || role === "platform_admin";

export async function createGroup(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || !isTeacher(profile.role) || profile.status !== "active") return { error: "generic" };

  const name = String(fd.get("name") ?? "").trim();
  if (name.length < 1 || name.length > 80) return { error: "required" };
  const levelRaw = String(fd.get("level") ?? "");
  const level = (LEVELS as readonly string[]).includes(levelRaw) ? levelRaw : null;

  const supabase = await createClient(); // RLS: teacher_id must equal the caller
  const { error } = await supabase.from("groups").insert({ teacher_id: profile.id, name, level });
  if (error) return { error: "generic" };
  revalidatePath(`/${lang}/teacher/groups`);
  return { ok: true };
}

export async function addStudentToGroup(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || !isTeacher(profile.role) || profile.status !== "active") return { error: "generic" };

  const groupId = String(fd.get("groupId") ?? "");
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!z.uuid().safeParse(groupId).success || !z.email().safeParse(email).success) return { error: "notFound" };

  const supabase = await createClient();
  // The caller must own this group (checked again by RLS on insert).
  const { data: group } = await supabase.from("groups").select("id").eq("id", groupId).eq("teacher_id", profile.id).maybeSingle();
  if (!group && profile.role !== "platform_admin") return { error: "generic" };

  // Teachers cannot see students outside their groups, so the lookup by email runs on the server.
  const admin = createAdminClient();
  const { data: student } = await admin.from("profiles").select("id, role").eq("email", email).maybeSingle();
  if (!student) return { error: "notFound" };
  if (student.role !== "student") return { error: "notStudent" };

  const { error } = await supabase.from("group_members").insert({ group_id: groupId, student_id: student.id });
  if (error) return { error: error.code === "23505" ? "alreadyIn" : "generic" };
  revalidatePath(`/${lang}/teacher/groups`);
  return { ok: true };
}

export async function removeStudentFromGroup(fd: FormData) {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  const groupId = String(fd.get("groupId") ?? "");
  const studentId = String(fd.get("studentId") ?? "");
  if (!z.uuid().safeParse(groupId).success || !z.uuid().safeParse(studentId).success) return;
  const supabase = await createClient(); // RLS: only the group's teacher may delete
  await supabase.from("group_members").delete().eq("group_id", groupId).eq("student_id", studentId);
  revalidatePath(`/${lang}/teacher/groups`);
}
