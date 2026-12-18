import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { authText } from "@/i18n/auth-text";
import { AuthCard } from "@/components/layout/auth-card";
import { LoginForm } from "@/components/forms/auth-forms";
import { getSessionProfile, homeFor } from "@/modules/auth/session";

export default async function LoginPage({ params, searchParams }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await getSessionProfile();
  if (profile) redirect(`/${lang}/${homeFor(profile.role)}`);
  const dict = await getDictionary(lang);
  const sp = await searchParams;
  return (
    <AuthCard
      title={dict.auth.loginTitle}
      footer={
        <>
          {dict.auth.noAccount}{" "}
          <Link href={`/${lang}/signup`} className="font-semibold text-brand-700 hover:underline">
            {dict.common.signup}
          </Link>
        </>
      }
    >
      <LoginForm lang={lang} t={authText(dict)} linkExpired={sp.link === "expired"} />
    </AuthCard>
  );
}
