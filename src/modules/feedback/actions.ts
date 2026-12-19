"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale } from "@/i18n/config";
import { FEEDBACK_STATUSES, parseFeedback } from "./validate";

const clock = () => Date.now();
const recent = new Map<string, number[]>();

/** Any signed-in user: report a problem or idea. At most 10 reports in 10 minutes per user. */
export async function sendFeedback(input: { category: string; message: string; page: string }): Promise<{ ok: true } | { error: string }> {
  const profile = await getSessionProfile();
  if (!profile) return { error: "signedOut" };
  const parsed = parseFeedback(input);
  if (!parsed.ok) return { error: parsed.error };
  const now = clock();
  const mine = (recent.get(profile.id) ?? []).filter((t) => now - t < 10 * 60_000);
  if (mine.length >= 10) return { error: "tooMany" };
  recent.set(profile.id, [...mine, now]);
  const supabase = await createClient();
  const { error } = await supabase.from("feedback").insert({ user_id: profile.id, category: parsed.category, message: parsed.message, page: parsed.page });
  return error ? { error: "generic" } : { ok: true };
}

/** Platform admin: change a report's status and note (RLS also allows only the admin). */
export async function updateFeedback(lang: string, id: string, fd: FormData) {
  const profile = await getSessionProfile();
  if (profile?.role !== "platform_admin" || !z.uuid().safeParse(id).success) return;
  const status = FEEDBACK_STATUSES.find((s) => s === fd.get("status"));
  if (!status) return;
  const note = String(fd.get("note") ?? "").trim().slice(0, 2000) || null;
  const supabase = await createClient();
  await supabase.from("feedback").update({ status, admin_note: note, resolved_at: status === "resolved" ? new Date().toISOString() : null }).eq("id", id);
  revalidatePath(`/${hasLocale(lang) ? lang : defaultLocale}/studio/feedback`);
}
