import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { dueWords } from "@/modules/vocab/queries";
import { PageTitle } from "@/components/ui";
import { ReviewSession } from "@/components/vocab/review";

export const dynamic = "force-dynamic";

export default async function VocabReviewPage({ params }: PageProps<"/[lang]/vocabulary/review">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const cards = await dueWords(profile.id);
  const tl = lang === "ru" ? "ru" : lang === "uz" ? "uz" : profile.explanation_locale;
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Link href={`/${lang}/vocabulary`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.vocab.title}</Link>
      <PageTitle title={dict.vocab.reviewTitle} subtitle={dict.vocab.reviewIntro} />
      <ReviewSession cards={cards} tl={tl} t={dict.vocab as unknown as Record<string, string>} />
    </div>
  );
}
