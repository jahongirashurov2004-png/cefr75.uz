import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listPracticeGroups, myBestScores } from "@/modules/practice/queries";
import { PART_NAMES } from "@/modules/practice/types";
import { Badge, Card, PageTitle } from "@/components/ui";

const PARTS = { reading: ["R1", "R2", "R3", "R4", "R5"], listening: ["L1", "L2", "L3", "L4", "L5", "L6"] } as const;

export default async function PracticeList({ params }: PageProps<"/[lang]/practice/[skill]">) {
  const { lang, skill } = await params;
  if (!hasLocale(lang) || (skill !== "reading" && skill !== "listening")) notFound();
  const dict = await getDictionary(lang);
  const profile = await getSessionProfile();
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const [groups, best] = await Promise.all([listPracticeGroups(skill), myBestScores(profile.id)]);
  const p = dict.practice;

  return (
    <div className="space-y-6">
      <PageTitle title={skill === "reading" ? p.readingTitle : p.listeningTitle} subtitle={p.intro} />
      {PARTS[skill].map((part) => {
        const sets = groups.filter((g) => g.exam_part === part);
        return (
          <Card key={part}>
            <h2 className="font-semibold">{PART_NAMES[part]}</h2>
            {sets.length === 0 ? (
              <p className="mt-2 text-sm text-muted">{p.noSets}</p>
            ) : (
              <ul className="mt-3 divide-y divide-line">
                {sets.map((g) => {
                  const b = best[g.id];
                  return (
                    <li key={g.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div>
                        <p className="font-medium">{g.title ?? part}</p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted">
                          {g.level && <Badge>{g.level}</Badge>}
                          {fmt(p.questions, { n: g.count })}
                          {b && <Badge tone="mint">{fmt(p.best, { score: b.score, max: b.max })}</Badge>}
                        </p>
                      </div>
                      <Link
                        href={`/${lang}/practice/set/${g.id}`}
                        className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
                      >
                        {p.start}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}
