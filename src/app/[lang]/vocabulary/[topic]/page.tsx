import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getTopicWords, vocabTopicTitle } from "@/modules/vocab/queries";
import { PageTitle } from "@/components/ui";
import { WordList } from "@/components/vocab/word-list";
import { VocabActivities } from "@/components/vocab/activities";

export default async function VocabTopicPage({ params }: PageProps<"/[lang]/vocabulary/[topic]">) {
  const { lang, topic } = await params;
  if (!hasLocale(lang) || !/^[a-z0-9_-]{1,40}$/.test(topic) || topic === "review" || topic === "notebook") notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const [words, title] = await Promise.all([getTopicWords(profile.id, topic), vocabTopicTitle(topic, lang)]);
  if (!words.length || !title) notFound();
  const t = dict.vocab as unknown as Record<string, string>;
  const tl = lang === "ru" ? "ru" : lang === "uz" ? "uz" : profile.explanation_locale;
  const name = title;
  return (
    <div className="space-y-6">
      <Link href={`/${lang}/vocabulary`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.vocab.title}</Link>
      <PageTitle title={name} subtitle={dict.vocab.topicIntro} />
      <section className="space-y-3">
        <h2 className="font-semibold">{dict.vocab.practiceTitle}</h2>
        <VocabActivities topic={topic} words={words} tl={tl} t={t} />
      </section>
      <section className="space-y-3">
        <h2 className="font-semibold">{dict.vocab.wordList}</h2>
        <WordList lang={lang} topic={topic} words={words} tl={tl} t={t} />
      </section>
    </div>
  );
}
