import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { requireRole } from "@/modules/auth/session";

/** Mock exams: every active account (students; teachers and admins can try them too). */
export default async function MockLayout({ children, params }: LayoutProps<"/[lang]/mock">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  await requireRole(lang, ["student", "teacher", "school_admin", "platform_admin"]);
  return <>{children}</>;
}
