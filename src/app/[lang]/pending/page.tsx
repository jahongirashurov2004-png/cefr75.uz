import { notFound, redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { authText } from "@/i18n/auth-text";
import { AuthCard } from "@/components/layout/auth-card";
import { ResendGuardianForm } from "@/components/forms/auth-forms";
import { getSessionProfile, homeFor } from "@/modules/auth/session";

export default async function PendingPage({ params }: PageProps<"/[lang]/pending">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await getSessionProfile();
  if (!profile) redirect(`/${lang}/login`);
  if (profile.status === "active") redirect(`/${lang}/${homeFor(profile.role)}`);
  const dict = await getDictionary(lang);
  const consent = profile.status === "pending_consent";
  return (
    <AuthCard title={dict.pending.title} subtitle={consent ? dict.pending.consentText : dict.pending.approvalText}>
      {consent && <ResendGuardianForm lang={lang} t={authText(dict)} labels={dict.pending} />}
    </AuthCard>
  );
}
