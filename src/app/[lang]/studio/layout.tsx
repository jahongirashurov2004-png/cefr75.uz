import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireRole } from "@/modules/auth/session";
import { PanelShell } from "@/components/layout/panel-shell";

/** Content studio: teachers, school admins and platform admins. */
export default async function StudioLayout({ children, params }: LayoutProps<"/[lang]/studio">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await requireRole(lang, ["teacher", "school_admin", "platform_admin"]);
  const dict = await getDictionary(lang);
  const nav =
    profile.role === "platform_admin"
      ? [
          { href: `/${lang}/admin`, label: dict.nav.overview },
          { href: `/${lang}/admin/users`, label: dict.nav.users },
          { href: `/${lang}/teacher/groups`, label: dict.nav.groups },
          { href: `/${lang}/teacher/assignments`, label: dict.nav.assignments },
          { href: `/${lang}/teacher/announcements`, label: dict.nav.announcements },
          { href: `/${lang}/studio`, label: dict.nav.studio },
          { href: `/${lang}/admin/outbox`, label: dict.nav.outbox },
        ]
      : [
          { href: `/${lang}/teacher`, label: dict.nav.overview },
          { href: `/${lang}/teacher/groups`, label: dict.nav.groups },
          { href: `/${lang}/teacher/assignments`, label: dict.nav.assignments },
          { href: `/${lang}/teacher/announcements`, label: dict.nav.announcements },
          { href: `/${lang}/studio`, label: dict.nav.studio },
        ];
  return (
    <PanelShell roleLabel={dict.roles[profile.role]} name={profile.full_name ?? profile.email ?? ""} nav={nav}>
      {children}
    </PanelShell>
  );
}
