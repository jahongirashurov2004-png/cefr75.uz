import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireRole } from "@/modules/auth/session";
import { PanelShell } from "@/components/layout/panel-shell";

export default async function TeacherLayout({ children, params }: LayoutProps<"/[lang]/teacher">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await requireRole(lang, ["teacher", "school_admin", "platform_admin"]);
  const dict = await getDictionary(lang);
  return (
    <PanelShell
      roleLabel={dict.roles[profile.role]}
      name={profile.full_name ?? profile.email ?? ""}
      nav={[
        { href: `/${lang}/teacher`, label: dict.nav.overview },
        { href: `/${lang}/teacher/groups`, label: dict.nav.groups },
        { href: `/${lang}/teacher/assignments`, label: dict.nav.assignments },
        { href: `/${lang}/teacher/marking`, label: dict.nav.marking },
        { href: `/${lang}/teacher/announcements`, label: dict.nav.announcements },
        { href: `/${lang}/studio`, label: dict.nav.studio },
      ]}
    >
      {children}
    </PanelShell>
  );
}
