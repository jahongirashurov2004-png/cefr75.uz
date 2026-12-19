import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { notebookWords } from "@/modules/vocab/queries";
import { PageTitle } from "@/components/ui";
import { Notebook } from "@/components/vocab/notebook";

export const dynamic = "force-dynamic";

export default async function VocabNotebookPage({ params }: PageProps<"/[lang]/vocabulary/notebook">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const words = await notebookWords(profile.id);
  const tl = lang === "ru" ? "ru" : lang === "uz" ? "uz" : profile.explanation_locale;
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link href={`/${lang}/vocabulary`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.vocab.title}</Link>
      <PageTitle title={dict.vocab.notebook} subtitle={dict.vocab.notebookIntro} />
      <Notebook words={words} tl={tl} t={dict.vocab as unknown as Record<string, string>} />
    </div>
  );
}
