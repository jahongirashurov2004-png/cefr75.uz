import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { normalizeCode, isCode } from "./validate";

/** Whether new accounts need an invite code (on by default during the beta). */
export async function inviteOnly(): Promise<boolean> {
  const { data } = await createAdminClient().from("app_settings").select("value").eq("key", "invite_only").maybeSingle();
  return data ? data.value === true : true;
}

/** Takes one use of the code, or returns false if it is unknown, used up, expired or switched off. */
export async function reserveInvite(raw: unknown): Promise<string | null> {
  const code = normalizeCode(raw);
  if (!isCode(code)) return null;
  const { data } = await createAdminClient().rpc("reserve_invite", { p_code: code });
  return data === true ? code : null;
}

export async function releaseInvite(code: string) {
  await createAdminClient().rpc("release_invite", { p_code: code });
}

export async function recordRedemption(code: string, userId: string) {
  await createAdminClient().from("invite_redemptions").insert({ code, user_id: userId });
}
