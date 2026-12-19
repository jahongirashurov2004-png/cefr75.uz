import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createSet } from "@/modules/studio/actions";
import { ImportContentButton } from "@/components/studio/import-content";
import { isAdmin, listStudioSets, type ContentStatus, type StudioListRow } from "@/modules/studio/queries";
import { PARTS } from "@/modules/studio/templates";
import { PART_NAMES } from "@/modules/practice/types";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";

const TONE: Record<ContentStatus, "grey" | "violet" | "mint" | "brand"> = { draft: "grey", in_review: "violet", published: "mint", archived: "grey" };

export default async function StudioPage({ params, searchParams }: PageProps<"/[lang]/studio">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const t = dict.studio;
  const admin = isAdmin(profile);
  const rows = await listStudioSets(profile);
  const queue = admin ? rows.filter((r) => r.status === "in_review") : [];
  const newFeedback = admin ? ((await createAdminClient().from("feedback").select("id", { count: "exact", head: true }).eq("status", "new")).count ?? 0) : 0;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium" });

  const table = (list: StudioListRow[], action: string) => (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-xs uppercase tracking-wide text-muted">
          <tr>
            <th className="py-2 pr-3">{t.colPart}</th>
            <th className="py-2 pr-3">{t.colTitle}</th>
            <th className="py-2 pr-3">{t.colLevel}</th>
            <th className="py-2 pr-3">{t.colStatus}</th>
            {admin && <th className="py-2 pr-3">{t.colAuthor}</th>}
            <th className="py-2 pr-3">{t.colUpdated}</th>
            <th className="py-2" />
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {list.map((r) => (
            <tr key={r.id}>
              <td className="py-2 pr-3 font-semibold text-violet-500">{r.exam_part}</td>
              <td className="py-2 pr-3">{r.title || <span className="text-muted">{t.untitled}</span>}</td>
              <td className="py-2 pr-3">{r.level}</td>
              <td className="py-2 pr-3">
                <Badge tone={TONE[r.status]}>{t.status[r.status]}</Badge>
              </td>
              {admin && <td className="py-2 pr-3 text-muted">{r.author_name ?? "—"}</td>}
              <td className="py-2 pr-3 text-muted">{date.format(new Date(r.updated_at))}</td>
              <td className="py-2 text-right">
                <Link href={`/${lang}/studio/${r.id}`} className="font-medium text-brand-700 hover:underline">
                  {action}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      {admin && (
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-brand-700">
          <Link href={`/${lang}/studio/mocks`} className="hover:underline">{dict.mock.builderTitle} →</Link>
          <Link href={`/${lang}/studio/feedback`} className="hover:underline">{dict.feedback.inboxTitle}{newFeedback ? ` (${newFeedback})` : ""} →</Link>
          <Link href={`/${lang}/studio/invites`} className="hover:underline">{dict.invites.title} →</Link>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {(["writing", "speaking", "grammar", "vocab"] as const).map((k) => (
          <Link key={k} href={`/${lang}/studio/library/${k}`} className="rounded-card border border-line bg-white p-4 shadow-sm hover:border-brand-500">
            <p className="font-semibold">{(dict.library as Record<string, string>)[`kind_${k}`]}</p>
            <p className="mt-1 text-xs text-muted">{(dict.library as Record<string, string>)[`kindIntro_${k}`]}</p>
          </Link>
        ))}
      </div>
      {admin && <ImportContentButton lang={lang} t={t as unknown as Record<string, string>} />}
      {sp.error === "create" && <Alert tone="error">{t.createError}</Alert>}

      {admin && (
        <Card>
          <h2 className="mb-3 font-semibold">
            {t.reviewQueue} ({queue.length})
          </h2>
          {queue.length ? table(queue, t.review) : <p className="text-sm text-muted">{t.reviewEmpty}</p>}
        </Card>
      )}

      <Card>
        <h2 className="font-semibold">{t.newSet}</h2>
        <p className="mt-1 text-sm text-muted">{t.newSetHint}</p>
        {(["reading", "listening"] as const).map((skill) => (
          <div key={skill} className="mt-4">
            <p className="mb-2 text-sm font-medium">{dict.nav[skill]}</p>
            <div className="flex flex-wrap gap-2">
              {PARTS.filter((p) => p.startsWith(skill === "reading" ? "R" : "L")).map((part) => (
                <form key={part} action={createSet.bind(null, lang, part)}>
                  <button
                    className="rounded-xl border border-line bg-white px-3 py-2 text-left text-sm hover:border-brand-500 hover:bg-brand-50"
                    title={PART_NAMES[part]}
                  >
                    <span className="font-semibold text-brand-700">{part}</span>{" "}
                    <span className="text-muted">{PART_NAMES[part]?.split(" — ")[1]}</span>
                  </button>
                </form>
              ))}
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <h2 className="mb-3 font-semibold">{admin ? t.allSets : t.mySets}</h2>
        {rows.length ? table(rows, t.open) : <p className="text-sm text-muted">{t.noSets}</p>}
      </Card>
    </div>
  );
}
