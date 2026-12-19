import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listVocabTopics } from "@/modules/vocab/queries";
import { Card, PageTitle } from "@/components/ui";

export default async function VocabularyHome({ params }: PageProps<"/[lang]/vocabulary">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.vocab;
  const { topics, stats } = await listVocabTopics(profile.id);
  const topicName = (k: string, title: Record<string, string | undefined>) => title[lang] || title.en || (t.topics as Record<string, string>)[k] || k;

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      <div className="grid gap-3 sm:grid-cols-4">
        <Link href={`/${lang}/vocabulary/review`} className={`rounded-card border p-4 shadow-sm ${stats.due ? "border-brand-500 bg-brand-50" : "border-line bg-white"}`}>
          <p className="text-sm text-muted">{t.dueToday}</p>
          <p className="mt-1 text-3xl font-bold text-brand-700">{stats.due}</p>
          <p className="mt-1 text-sm font-semibold text-brand-700">{stats.due ? `${t.reviewNow} →` : t.nothingDueShort}</p>
        </Link>
        <Card>
          <p className="text-sm text-muted">{t.learningNow}</p>
          <p className="mt-1 text-3xl font-bold">{stats.learning}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t.learnedWords}</p>
          <p className="mt-1 text-3xl font-bold text-mint-600">{stats.learned}</p>
        </Card>
        <Link href={`/${lang}/vocabulary/notebook`} className="rounded-card border border-line bg-white p-4 shadow-sm hover:border-violet-500">
          <p className="text-sm text-muted">{t.notebook}</p>
          <p className="mt-1 text-3xl font-bold text-violet-500">★ {stats.notebook}</p>
        </Link>
      </div>

      <section>
        <h2 className="mb-2 font-semibold">{t.topicsTitle}</h2>
        {!topics.length && <p className="text-sm text-muted">{t.none}</p>}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {topics.map((x) => (
            <Link key={x.topic} href={`/${lang}/vocabulary/${x.topic}`} className="group rounded-card border border-line bg-white p-4 shadow-sm hover:border-brand-500">
              <p className="font-semibold group-hover:text-brand-700">{topicName(x.topic, x.title)}</p>
              <p className="mt-0.5 text-xs text-muted">
                {fmt(t.wordsCount, { n: x.words })} · {x.levels.join("–")}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface">
                <div className="h-full bg-mint-600" style={{ width: `${(100 * x.learned) / x.words}%` }} />
              </div>
              <p className="mt-1 text-xs text-muted">{fmt(t.topicProgress, { learned: x.learned, learning: x.learning })}</p>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
