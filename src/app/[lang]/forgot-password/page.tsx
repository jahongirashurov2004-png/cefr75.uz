import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { authText } from "@/i18n/auth-text";
import { AuthCard } from "@/components/layout/auth-card";
import { ForgotPasswordForm } from "@/components/forms/auth-forms";

export default async function ForgotPasswordPage({ params }: PageProps<"/[lang]/forgot-password">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <AuthCard title={dict.auth.forgotTitle} subtitle={dict.auth.forgotText}>
      <ForgotPasswordForm lang={lang} t={authText(dict)} />
    </AuthCard>
  );
}
