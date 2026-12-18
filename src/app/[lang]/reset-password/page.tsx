import { notFound, redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { authText } from "@/i18n/auth-text";
import { AuthCard } from "@/components/layout/auth-card";
import { ResetPasswordForm } from "@/components/forms/auth-forms";
import { getSessionProfile } from "@/modules/auth/session";

/** Reached from the reset/invitation email after /auth/callback created a session. */
export default async function ResetPasswordPage({ params }: PageProps<"/[lang]/reset-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (!(await getSessionProfile())) redirect(`/${lang}/forgot-password`);
  const dict = await getDictionary(lang);
  return (
    <AuthCard title={dict.auth.resetTitle}>
      <ResetPasswordForm lang={lang} t={authText(dict)} />
    </AuthCard>
  );
}
