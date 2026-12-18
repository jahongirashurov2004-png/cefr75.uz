import { notFound, redirect } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getSessionProfile, homeFor } from "@/modules/auth/session";

/** Sends each user to the right panel for their role. */
export default async function DashboardRedirect({ params }: PageProps<"/[lang]/dashboard">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const profile = await getSessionProfile();
  if (!profile) redirect(`/${lang}/login`);
  if (profile.status === "pending_consent" || profile.status === "pending_approval") redirect(`/${lang}/pending`);
  redirect(`/${lang}/${homeFor(profile.role)}`);
}
