import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { authText } from "@/i18n/auth-text";
import { AuthCard } from "@/components/layout/auth-card";
import { SignupForm } from "@/components/forms/auth-forms";
import { getSessionProfile, homeFor } from "@/modules/auth/session";
import { inviteOnly } from "@/modules/invites/server";
import { normalizeCode } from "@/modules/invites/validate";

export default async function SignupPage({ params, searchParams }: PageProps<"/[lang]/signup">) {
  const { lang } = await params;
  const sp = await searchParams;
  if (!hasLocale(lang)) notFound();
  const profile = await getSessionProfile();
  if (profile) redirect(`/${lang}/${homeFor(profile.role)}`);
  const [dict, required] = await Promise.all([getDictionary(lang), inviteOnly()]);
  return (
    <AuthCard
      title={dict.auth.signupTitle}
      subtitle={dict.auth.signupText}
      footer={
        <>
          {dict.auth.haveAccount}{" "}
          <Link href={`/${lang}/login`} className="font-semibold text-brand-700 hover:underline">
            {dict.common.login}
          </Link>
        </>
      }
    >
      <SignupForm lang={lang} t={authText(dict)} inviteRequired={required} invite={normalizeCode(sp.invite)} />
    </AuthCard>
  );
}
