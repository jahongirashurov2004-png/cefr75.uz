"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteOrigin } from "@/lib/site-url";
import { hasLocale, defaultLocale, type Locale } from "@/i18n/config";
import { getSessionProfile, homeFor } from "./session";
import { confirmGuardianToken, sendGuardianRequest } from "./guardian";
import { POLICY_VERSION } from "@/modules/legal/content";
import { inviteOnly, recordRedemption, releaseInvite, reserveInvite } from "@/modules/invites/server";

export type FormState = { error?: string; ok?: boolean; info?: Record<string, string> } | undefined;

const langOf = (fd: FormData): Locale => {
  const l = String(fd.get("lang") ?? "");
  return hasLocale(l) ? l : defaultLocale;
};

function authErrorKey(message: string | undefined): string {
  const m = (message ?? "").toLowerCase();
  if (m.includes("invalid login")) return "invalidCredentials";
  if (m.includes("not confirmed")) return "emailNotConfirmed";
  if (m.includes("already registered") || m.includes("already exists")) return "userExists";
  if (m.includes("email rate limit") || m.includes("over_email_send_rate_limit")) return "emailLimit";
  if (m.includes("password")) return "weakPassword";
  if (m.includes("rate") || m.includes("too many")) return "rateLimited";
  if (m.includes("email")) return "invalidEmail";
  return "generic";
}

// ---------- Login ----------
export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "invalidCredentials" };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorKey(error.message) };

  const profile = await getSessionProfile();
  redirect(`/${lang}/${profile ? homeFor(profile.role) : "student"}`);
}

// ---------- Sign-up ----------
const currentYear = new Date().getFullYear();
const signupSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    email: z.email().trim().toLowerCase(),
    password: z.string().min(8).max(72),
    birthYear: z.coerce.number().int().min(currentYear - 100).max(currentYear - 6),
    guardianEmail: z.string().trim().toLowerCase().optional(),
    consent: z.literal("on"),
  });

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const parsed = signupSchema.safeParse({
    fullName: fd.get("fullName"),
    email: fd.get("email"),
    password: fd.get("password"),
    birthYear: fd.get("birthYear"),
    guardianEmail: fd.get("guardianEmail") || undefined,
    consent: fd.get("consent") ?? undefined,
  });
  if (!parsed.success) {
    const path = parsed.error.issues[0]?.path[0];
    const map: Record<string, string> = {
      email: "invalidEmail",
      password: "weakPassword",
      birthYear: "invalidBirthYear",
      consent: "consentRequired",
      fullName: "required",
    };
    return { error: map[String(path)] ?? "generic" };
  }
  const v = parsed.data;
  const under16 = currentYear - v.birthYear < 16;
  if (under16) {
    if (!v.guardianEmail || !z.email().safeParse(v.guardianEmail).success) return { error: "guardianRequired" };
    if (v.guardianEmail === v.email) return { error: "guardianSameEmail" };
  }

  // Beta: a valid invite code is needed. One use is taken now and given back if the account is not created.
  let invite: string | null = null;
  if (await inviteOnly()) {
    invite = await reserveInvite(fd.get("inviteCode"));
    if (!invite) return { error: "inviteInvalid" };
  }

  const origin = await siteOrigin();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: v.email,
    password: v.password,
    options: {
      data: { full_name: v.fullName, birth_year: String(v.birthYear), locale: lang },
      emailRedirectTo: `${origin}/auth/callback?next=/${lang}/dashboard`,
    },
  });
  // Supabase hides existing accounts by returning a user with no identities.
  if (error || !data.user || data.user.identities?.length === 0) {
    if (invite) await releaseInvite(invite);
    return { error: error ? authErrorKey(error.message) : "userExists" };
  }

  const admin = createAdminClient();
  if (invite) await recordRedemption(invite, data.user.id);
  await admin.from("consent_records").insert({
    user_id: data.user.id,
    policy_version: POLICY_VERSION,
    purposes: ["learning", "progress_tracking", "teacher_access"],
  });
  if (under16 && v.guardianEmail) {
    await sendGuardianRequest({
      studentId: data.user.id,
      studentName: v.fullName,
      guardianEmail: v.guardianEmail,
      lang,
      origin,
    });
  }
  return { ok: true, info: { email: v.email, guardian: under16 ? "1" : "" } };
}

// ---------- Logout ----------
export async function logout(fd: FormData) {
  const lang = langOf(fd);
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(`/${lang}`);
}

// ---------- Password reset ----------
export async function requestPasswordReset(_: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!z.email().safeParse(email).success) return { error: "invalidEmail" };
  const origin = await siteOrigin();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/${lang}/reset-password`,
  });
  // Same answer whether or not the account exists (no account enumeration).
  const key = error ? authErrorKey(error.message) : null;
  if (key === "rateLimited" || key === "emailLimit") return { error: key };
  return { ok: true };
}

export async function updatePassword(_: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  if (password.length < 8) return { error: "weakPassword" };
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorKey(error.message) };
  return { ok: true };
}

// ---------- Guardian consent ----------
export async function resendGuardianRequest(_: FormState, fd: FormData): Promise<FormState> {
  const lang = langOf(fd);
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "pending_consent") return { error: "generic" };

  const admin = createAdminClient();
  const { data: last } = await admin
    .from("guardian_consents")
    .select("guardian_email, requested_at")
    .eq("student_id", profile.id)
    .order("requested_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const guardianEmail = String(fd.get("guardianEmail") ?? last?.guardian_email ?? "").trim().toLowerCase();
  if (!z.email().safeParse(guardianEmail).success) return { error: "guardianRequired" };
  if (guardianEmail === profile.email) return { error: "guardianSameEmail" };
  if (last && Date.now() - new Date(last.requested_at).getTime() < 2 * 60_000) return { error: "rateLimited" };

  await sendGuardianRequest({
    studentId: profile.id,
    studentName: profile.full_name ?? profile.email ?? "",
    guardianEmail,
    lang,
    origin: await siteOrigin(),
  });
  return { ok: true };
}

export async function confirmGuardian(_: FormState, fd: FormData): Promise<FormState> {
  const ok = await confirmGuardianToken(String(fd.get("token") ?? ""));
  return ok ? { ok: true } : { error: "invalid" };
}
