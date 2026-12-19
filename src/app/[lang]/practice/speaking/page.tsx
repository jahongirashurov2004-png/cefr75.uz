import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listMyPractice, listPracticeSets } from "@/modules/wsp/queries";
import { PracticeHome } from "@/components/wsp/practice-home";
import { whoMarks } from "@/modules/marking/who";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: PageProps<"/[lang]/practice/speaking">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const [sets, mine] = await Promise.all([listPracticeSets("speaking"), listMyPractice(profile.id, "speaking")]);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });
  const { teachers } = await whoMarks(profile.id);
  return <PracticeHome teachers={teachers} lang={lang} skill="speaking" sets={sets} mine={mine} t={{ ...(dict.mock as unknown as Record<string, string>), ...(dict.wsp as unknown as Record<string, string>) }} error={typeof sp.error === "string" ? sp.error : undefined} date={date} />;
}
