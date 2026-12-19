"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";

const isTeacher = (role?: string) => role === "teacher" || role === "school_admin" || role === "platform_admin";
const schema = z.object({
  target: z.union([z.literal("all"), z.uuid()]),
  title: z.string().trim().min(1).max(150),
  body: z.string().trim().min(1).max(3000),
});

/** A teacher posts to one of their groups; a platform admin may also post to everyone. */
export async function postAnnouncement(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || !isTeacher(profile.role) || profile.status !== "active") return { error: "generic" };
  const parsed = schema.safeParse({ target: fd.get("target"), title: fd.get("title"), body: fd.get("body") });
  if (!parsed.success) return { error: "required" };
  const { target, title, body } = parsed.data;
  if (target === "all" && profile.role !== "platform_admin") return { error: "generic" };

  const supabase = await createClient(); // RLS: group must be the teacher's own; "everyone" is admin-only
  const { data: ann, error } = await supabase
    .from("announcements")
    .insert({ author_id: profile.id, group_id: target === "all" ? null : target, title, body })
    .select("id")
    .single();
  if (error || !ann) {
    console.error("postAnnouncement failed:", error?.message);
    return { error: "generic" };
  }

  // One "new announcement" notification per recipient (each user can read and clear only their own).
  const admin = createAdminClient();
  const recipients =
    target === "all"
      ? ((await admin.from("profiles").select("id").eq("status", "active").neq("id", profile.id)).data ?? []).map((p) => p.id)
      : ((await admin.from("group_members").select("student_id").eq("group_id", target)).data ?? []).map((m) => m.student_id);
  for (let i = 0; i < recipients.length; i += 500) {
    await admin.from("notifications").insert(
      recipients.slice(i, i + 500).map((user_id) => ({ user_id, kind: "announcement", payload: { announcement_id: ann.id } })),
    );
  }
  revalidatePath(`/${lang}/teacher/announcements`);
  return { ok: true };
}

export async function deleteAnnouncement(lang: string, id: string) {
  const profile = await getSessionProfile();
  if (!profile || !z.uuid().safeParse(id).success) return;
  const supabase = await createClient(); // RLS: author or admin only
  const { data } = await supabase.from("announcements").delete().eq("id", id).select("id");
  if (data?.length) await createAdminClient().from("notifications").delete().eq("kind", "announcement").contains("payload", { announcement_id: id });
  revalidatePath(`/${hasLocale(lang) ? lang : defaultLocale}/teacher/announcements`);
}

/** The signed-in user marks their own announcement notifications as seen. */
export async function markAnnouncementsRead() {
  const profile = await getSessionProfile();
  if (!profile) return;
  const supabase = await createClient(); // RLS: own notifications only
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", profile.id).eq("kind", "announcement").is("read_at", null);
}
