import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { AuthCard } from "@/components/layout/auth-card";
import { ButtonLink } from "@/components/ui";

export default async function NoAccessPage({ params }: PageProps<"/[lang]/no-access">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <AuthCard title={dict.noAccess.title} subtitle={dict.noAccess.text}>
      <ButtonLink href={`/${lang}/dashboard`}>{dict.noAccess.toDashboard}</ButtonLink>
    </AuthCard>
  );
}
