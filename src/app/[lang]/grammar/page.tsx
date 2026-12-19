import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listGrammarTopics, type Multi3 } from "@/modules/grammar/queries";
import { Badge, PageTitle } from "@/components/ui";

const pick = (m: Multi3, l: string) => m[l as keyof Multi3] || m.en || "";

export default async function GrammarHome({ params }: PageProps<"/[lang]/grammar">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.grammar;
  const topics = await listGrammarTopics(profile.id);
  const levels = [...new Set(topics.map((x) => x.level))];
  const done = topics.filter((x) => x.done).length;

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      {topics.length > 0 && <p className="text-sm text-muted">{fmt(t.progress, { done, n: topics.length })}</p>}
      {!topics.length && <p className="text-sm text-muted">{t.none}</p>}
      {levels.map((lv) => (
        <section key={lv}>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-violet-500">{lv}</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {topics
              .filter((x) => x.level === lv)
              .map((x) => (
                <Link key={x.id} href={`/${lang}/grammar/${x.slug}`} className="group rounded-card border border-line bg-white p-4 shadow-sm transition hover:border-brand-500">
                  <p className="font-semibold group-hover:text-brand-700">{pick(x.title, lang)}</p>
                  {lang !== "en" && <p className="text-xs text-muted">{x.title.en}</p>}
                  <div className="mt-2">
                    {x.best === null ? <Badge tone="grey">{t.notStarted}</Badge> : x.done ? <Badge tone="mint">✓ {fmt(t.best, { p: x.best })}</Badge> : <Badge tone="violet">{fmt(t.best, { p: x.best })}</Badge>}
                  </div>
                </Link>
              ))}
          </div>
        </section>
      ))}
    </div>
  );
}
