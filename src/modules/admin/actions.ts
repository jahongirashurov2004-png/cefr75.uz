"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteOrigin } from "@/lib/site-url";
import { getSessionProfile } from "@/modules/auth/session";
import { hasLocale, defaultLocale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";

const ROLES = ["student", "teacher", "school_admin", "platform_admin"] as const;

async function requireAdmin() {
  const profile = await getSessionProfile();
  if (!profile || profile.role !== "platform_admin" || profile.status !== "active") throw new Error("forbidden");
  return profile;
}

export async function changeRole(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  let me;
  try {
    me = await requireAdmin();
  } catch {
    return { error: "generic" };
  }
  const userId = String(fd.get("userId") ?? "");
  const role = String(fd.get("role") ?? "");
  if (!z.uuid().safeParse(userId).success || !(ROLES as readonly string[]).includes(role)) return { error: "generic" };
  if (userId === me.id) return { error: "cannotChangeSelf" };

  // Runs as the admin user: RLS and the role-guard trigger both allow platform admins.
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", userId);
  if (error) return { error: "generic" };

  const admin = createAdminClient();
  if (role === "teacher" || role === "school_admin") {
    await admin.from("teacher_profiles").upsert({ user_id: userId }, { onConflict: "user_id", ignoreDuplicates: true });
  }
  await admin.from("audit_log").insert({
    actor_id: me.id,
    action: "role_changed",
    entity: "profiles",
    entity_id: userId,
    details: { role },
  });
  revalidatePath(`/${lang}/admin/users`);
  return { ok: true };
}

export async function inviteTeacher(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  let me;
  try {
    me = await requireAdmin();
  } catch {
    return { error: "generic" };
  }
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const fullName = String(fd.get("fullName") ?? "").trim();
  if (!z.email().safeParse(email).success) return { error: "invalidEmail" };

  const admin = createAdminClient();
  const origin = await siteOrigin();
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { full_name: fullName, locale: lang },
    redirectTo: `${origin}/auth/callback?next=/${lang}/reset-password`,
  });
  if (error || !data.user) {
    const m = (error?.message ?? "").toLowerCase();
    return { error: m.includes("already") ? "userExists" : m.includes("rate") ? "rateLimited" : "generic" };
  }
  await admin.from("profiles").update({ role: "teacher" }).eq("id", data.user.id);
  await admin.from("teacher_profiles").upsert({ user_id: data.user.id }, { onConflict: "user_id", ignoreDuplicates: true });
  await admin.from("audit_log").insert({
    actor_id: me.id,
    action: "teacher_invited",
    entity: "profiles",
    entity_id: data.user.id,
    details: { email },
  });
  revalidatePath(`/${lang}/admin/users`);
  return { ok: true };
}
