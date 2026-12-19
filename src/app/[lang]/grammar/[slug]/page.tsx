import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getGrammarTopic } from "@/modules/grammar/queries";
import { PageTitle } from "@/components/ui";
import { GrammarLesson } from "@/components/grammar/grammar-lesson";

export default async function GrammarTopicPage({ params }: PageProps<"/[lang]/grammar/[slug]">) {
  const { lang, slug } = await params;
  if (!hasLocale(lang) || !/^[a-z0-9-]{1,80}$/.test(slug)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const topic = await getGrammarTopic(slug);
  if (!topic) notFound();
  const initial = lang === "en" ? "en" : lang === "ru" ? "ru" : "uz";
  return (
    <div className="space-y-4">
      <Link href={`/${lang}/grammar`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.grammar.title}</Link>
      <PageTitle title={topic.title[initial] || topic.title.en || ""} subtitle={`${topic.level}${initial !== "en" && topic.title.en ? ` · ${topic.title.en}` : ""}`} />
      <GrammarLesson topic={topic} initialLang={initial} t={dict.grammar as unknown as Record<string, string>} isStudent={profile.role === "student"} />
    </div>
  );
}
