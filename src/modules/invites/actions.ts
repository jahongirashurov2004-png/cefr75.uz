"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";
import { generateCode, isCode, normalizeCode } from "./validate";

const path = (lang: string) => `/${hasLocale(lang) ? lang : defaultLocale}/studio/invites`;
async function admin() {
  const p = await getSessionProfile();
  return p?.role === "platform_admin" && p.status === "active" ? p : null;
}

/** Create a code (typed or generated) with a number of uses and an optional expiry in days. */
export async function createInvite(_: FormState, fd: FormData): Promise<FormState> {
  const p = await admin();
  if (!p) return { error: "generic" };
  const typed = normalizeCode(fd.get("code"));
  if (typed && !isCode(typed)) return { error: "inviteFormat" };
  const code = typed || generateCode((n) => randomBytes(n));
  const uses = Number(fd.get("maxUses") ?? 1);
  if (!Number.isInteger(uses) || uses < 1 || uses > 500) return { error: "inviteUses" };
  const days = Number(fd.get("days") || 0);
  if (!Number.isInteger(days) || days < 0 || days > 365) return { error: "inviteDays" };
  const note = String(fd.get("note") ?? "").trim().slice(0, 200) || null;
  const supabase = await createClient();
  const { error } = await supabase.from("invite_codes").insert({
    code, note, max_uses: uses, created_by: p.id,
    expires_at: days ? new Date(Date.now() + days * 86_400_000).toISOString() : null,
  });
  if (error) return { error: error.code === "23505" ? "inviteExists" : "generic" };
  revalidatePath(path(String(fd.get("lang"))));
  return { ok: true, info: { code } };
}

export async function setInviteActive(lang: string, code: string, active: boolean) {
  if (!(await admin()) || !isCode(code)) return;
  const supabase = await createClient();
  await supabase.from("invite_codes").update({ active }).eq("code", code);
  revalidatePath(path(lang));
}

export async function setInviteOnly(lang: string, on: boolean) {
  if (!(await admin())) return;
  const supabase = await createClient();
  await supabase.from("app_settings").upsert({ key: "invite_only", value: on, updated_at: new Date().toISOString() });
  revalidatePath(path(lang));
}
