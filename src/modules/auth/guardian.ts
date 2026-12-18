import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import { getMessaging } from "@/adapters/messaging";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";

const TOKEN_DAYS = 7;
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Creates a one-time consent token (only its hash is stored) and sends it to the guardian. */
export async function sendGuardianRequest(opts: {
  studentId: string;
  studentName: string;
  guardianEmail: string;
  lang: Locale;
  origin: string;
}) {
  const admin = createAdminClient();
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + TOKEN_DAYS * 86400_000).toISOString();

  const { error } = await admin.from("guardian_consents").insert({
    student_id: opts.studentId,
    guardian_email: opts.guardianEmail,
    method: "email",
    token_hash: hashToken(token),
    expires_at: expires,
  });
  if (error) throw new Error(error.message);

  const dict = await getDictionary(opts.lang);
  const link = `${opts.origin}/${opts.lang}/guardian/confirm?token=${encodeURIComponent(token)}`;
  await getMessaging().send({
    channel: "email",
    kind: "guardian_consent",
    to: opts.guardianEmail,
    subject: dict.guardian.emailSubject,
    text: fmt(dict.guardian.emailBody, { name: opts.studentName, link }),
  });
}

/** Validates a token; if valid, records consent and activates the student. */
export async function confirmGuardianToken(token: string): Promise<boolean> {
  if (!token || token.length < 20) return false;
  const admin = createAdminClient();
  const { data: row } = await admin
    .from("guardian_consents")
    .select("id, student_id, expires_at, consented_at, revoked_at")
    .eq("token_hash", hashToken(token))
    .maybeSingle();
  if (!row || row.revoked_at) return false;
  if (row.consented_at) return true; // already confirmed: idempotent
  if (row.expires_at && new Date(row.expires_at) < new Date()) return false;

  const now = new Date().toISOString();
  const { error: e1 } = await admin.from("guardian_consents").update({ consented_at: now }).eq("id", row.id);
  if (e1) return false;
  const { error: e2 } = await admin
    .from("profiles")
    .update({ status: "active" })
    .eq("id", row.student_id)
    .eq("status", "pending_consent");
  if (e2) return false;
  await admin.from("audit_log").insert({
    actor_id: null,
    action: "guardian_consent_confirmed",
    entity: "profiles",
    entity_id: row.student_id,
    details: { consent_id: row.id },
  });
  return true;
}
