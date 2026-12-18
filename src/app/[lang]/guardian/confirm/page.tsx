import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { AuthCard } from "@/components/layout/auth-card";
import { GuardianConfirmForm } from "@/components/forms/auth-forms";
import { Alert } from "@/components/ui";
import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "@/modules/auth/guardian";

/** Public page opened by the parent/guardian from the consent email. */
export default async function GuardianConfirmPage({ params, searchParams }: PageProps<"/[lang]/guardian/confirm">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const token = String((await searchParams).token ?? "");

  let studentName: string | null = null;
  if (token.length >= 20) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("guardian_consents")
      .select("expires_at, revoked_at, student:profiles!guardian_consents_student_id_fkey(full_name)")
      .eq("token_hash", hashToken(token))
      .maybeSingle();
    const valid = data && !data.revoked_at && (!data.expires_at || new Date(data.expires_at) > new Date());
    const student = data?.student as { full_name: string | null } | { full_name: string | null }[] | null | undefined;
    if (valid) studentName = (Array.isArray(student) ? student[0]?.full_name : student?.full_name) ?? "—";
  }

  return (
    <AuthCard title={dict.guardian.title}>
      {studentName ? (
        <div className="space-y-5">
          <p className="text-sm leading-relaxed text-ink">{fmt(dict.guardian.text, { name: studentName })}</p>
          <GuardianConfirmForm token={token} labels={dict.guardian} />
        </div>
      ) : (
        <Alert tone="error">{dict.guardian.invalid}</Alert>
      )}
    </AuthCard>
  );
}
