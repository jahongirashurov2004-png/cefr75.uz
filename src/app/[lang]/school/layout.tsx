import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { requireRole } from "@/modules/auth/session";
import { PanelShell } from "@/components/layout/panel-shell";

export default async function SchoolLayout({ children, params }: LayoutProps<"/[lang]/school">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await requireRole(lang, ["school_admin", "platform_admin"]);
  const dict = await getDictionary(lang);
  return (
    <PanelShell
      roleLabel={dict.roles[profile.role]}
      name={profile.full_name ?? profile.email ?? ""}
      nav={[
        { href: `/${lang}/school`, label: dict.nav.overview },
        { href: `/${lang}/teacher/groups`, label: dict.nav.groups },
      ]}
    >
      {children}
    </PanelShell>
  );
}
