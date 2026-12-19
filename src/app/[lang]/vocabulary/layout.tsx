import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { requireRole } from "@/modules/auth/session";

/** Vocabulary centre: every active account (teachers and admins can look too). */
export default async function Layout({ children, params }: LayoutProps<"/[lang]/vocabulary">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  await requireRole(lang, ["student", "teacher", "school_admin", "platform_admin"]);
  return <>{children}</>;
}
