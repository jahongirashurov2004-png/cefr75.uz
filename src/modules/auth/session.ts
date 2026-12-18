import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Locale } from "@/i18n/config";

export type Role = "student" | "teacher" | "school_admin" | "platform_admin" | "guardian";
export type AccountStatus = "active" | "pending_consent" | "pending_approval" | "suspended" | "deactivated";

export type Profile = {
  id: string;
  role: Role;
  status: AccountStatus;
  full_name: string | null;
  email: string | null;
  interface_locale: Locale;
  explanation_locale: "uz" | "ru";
};

/** The logged-in user and their profile, or null. Cached per request. */
export const getSessionProfile = cache(async (): Promise<Profile | null> => {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id, role, status, full_name, email, interface_locale, explanation_locale")
    .eq("id", userId)
    .single();
  return (data as Profile) ?? null;
});

/** Where each role lands after login. */
export function homeFor(role: Role): string {
  switch (role) {
    case "platform_admin":
      return "admin";
    case "school_admin":
      return "school";
    case "teacher":
      return "teacher";
    default:
      return "student";
  }
}

/**
 * Guard for a panel. Redirects to login if signed out, to the pending page if the
 * account is waiting for consent/approval, and to "no access" if the role is wrong.
 * Note: this is the UI guard; the database rules (RLS) are the real protection.
 */
export async function requireRole(lang: Locale, allowed: Role[]): Promise<Profile> {
  const profile = await getSessionProfile();
  if (!profile) redirect(`/${lang}/login`);
  if (profile.status === "pending_consent" || profile.status === "pending_approval") {
    redirect(`/${lang}/pending`);
  }
  if (profile.status !== "active") redirect(`/${lang}/no-access`);
  if (!allowed.includes(profile.role)) redirect(`/${lang}/no-access`);
  return profile;
}
