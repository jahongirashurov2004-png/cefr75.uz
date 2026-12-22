"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";
import { createAdminClient } from "@/lib/supabase/admin";
import { decodeChoice, type HomeworkRef } from "./kinds";
import { mockSetIds } from "@/modules/wsp/queries";

const isTeacher = (role?: string) => role === "teacher" || role === "school_admin" || role === "platform_admin";

const schema = z.object({
  groupId: z.uuid(),
  choice: z.string().max(120),
  due: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  note: z.string().max(1000),
});

type Pick = { title: string; ref: HomeworkRef };

/** The chosen homework, if it is published practice material (never a mock paper). */
async function resolveChoice(choice: string): Promise<Pick | null> {
  const c = decodeChoice(choice);
  if (!c) return null;
  const admin = createAdminClient();
  switch (c.kind) {
    case "item_group": {
      const { data } = await admin.from("item_groups").select("id, title, exam_part").eq("id", c.id).eq("status", "published").eq("purpose", "practice").maybeSingle();
      return data ? { title: `${data.exam_part} · ${data.title ?? ""}`.trim(), ref: { kind: c.kind, id: data.id } } : null;
    }
    case "grammar_topic": {
      const { data } = await admin.from("grammar_topics").select("id, slug, title").eq("id", c.id).eq("status", "published").maybeSingle();
      const t = data?.title as { en?: string } | null;
      return data ? { title: `Grammar · ${t?.en ?? data.slug}`, ref: { kind: c.kind, id: data.id, slug: data.slug } } : null;
    }
    case "vocab_list": {
      const { data } = await admin.from("vocab_topics").select("slug, title").eq("slug", c.id).eq("status", "published").maybeSingle();
      const t = data?.title as { en?: string } | null;
      return data ? { title: `Vocabulary · ${t?.en ?? data.slug}`, ref: { kind: c.kind, id: data.slug } } : null;
    }
    case "writing_set":
    case "speaking_set": {
      const table = c.kind === "writing_set" ? "writing_sets" : "speaking_sets";
      const [{ data }, mocks] = await Promise.all([admin.from(table).select("id, title").eq("id", c.id).eq("status", "published").maybeSingle(), mockSetIds()]);
      if (!data || (c.kind === "writing_set" ? mocks.W : mocks.S).has(data.id)) return null;
      return { title: `${c.kind === "writing_set" ? "Writing" : "Speaking"} · ${data.title}`, ref: { kind: c.kind, id: data.id } };
    }
  }
}

/** Give homework (a practice set, grammar topic, word list, or Writing/Speaking set) to one of the teacher's groups. */
export async function createAssignment(_: FormState, fd: FormData): Promise<FormState> {
  const lang: Locale = hasLocale(String(fd.get("lang"))) ? (String(fd.get("lang")) as Locale) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || !isTeacher(profile.role) || profile.status !== "active") return { error: "generic" };
  const parsed = schema.safeParse({ groupId: fd.get("groupId"), choice: fd.get("choice") ?? fd.get("setId") ?? "", due: fd.get("due") ?? "", note: fd.get("note") ?? "" });
  if (!parsed.success) return { error: "required" };
  const { groupId, due, note } = parsed.data;
  // Older form posts sent only a set id.
  const choice = parsed.data.choice.includes(":") ? parsed.data.choice : `item_group:${parsed.data.choice}`;

  const supabase = await createClient();
  const [{ data: group }, picked] = await Promise.all([
    supabase.from("groups").select("id").eq("id", groupId).eq("teacher_id", profile.id).maybeSingle(),
    resolveChoice(choice),
  ]);
  if (!group || !picked) return { error: "generic" };

  // Deadline = the end of the chosen day in Tashkent (UTC+5).
  const dueAt = due ? new Date(`${due}T23:59:00+05:00`).toISOString() : null;
  const { data: created, error } = await supabase // RLS: teacher_id must be the caller and the group theirs
    .from("assignments")
    .insert({
      teacher_id: profile.id,
      group_id: groupId,
      title: picked.title,
      instructions: note.trim() || null,
      content_ref: picked.ref,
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
