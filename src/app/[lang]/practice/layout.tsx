import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { requireRole } from "@/modules/auth/session";

/** Practice is open to every active account (students, and teachers/admins to preview). */
export default async function PracticeLayout({ children, params }: LayoutProps<"/[lang]/practice">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  await requireRole(lang, ["student", "teacher", "school_admin", "platform_admin"]);
  return <>{children}</>;
}
