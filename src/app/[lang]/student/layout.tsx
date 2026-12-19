import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireRole } from "@/modules/auth/session";
import { PanelShell } from "@/components/layout/panel-shell";

export default async function StudentLayout({ children, params }: LayoutProps<"/[lang]/student">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await requireRole(lang, ["student"]);
  const dict = await getDictionary(lang);
  return (
    <PanelShell roleLabel={dict.roles.student} name={profile.full_name ?? profile.email ?? ""} nav={[
        { href: `/${lang}/student`, label: dict.nav.overview },
        { href: `/${lang}/practice/reading`, label: dict.nav.reading },
        { href: `/${lang}/practice/listening`, label: dict.nav.listening },
        { href: `/${lang}/practice/writing`, label: dict.nav.writing },
        { href: `/${lang}/practice/speaking`, label: dict.nav.speaking },
        { href: `/${lang}/grammar`, label: dict.nav.grammar },
        { href: `/${lang}/vocabulary`, label: dict.nav.vocabulary },
        { href: `/${lang}/mock`, label: dict.nav.mock },
      ]}>
      {children}
    </PanelShell>
  );
}
