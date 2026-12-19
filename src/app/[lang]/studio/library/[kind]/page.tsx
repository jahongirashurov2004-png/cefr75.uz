import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listLibrary } from "@/modules/library/queries";
import { createLibraryItem } from "@/modules/library/actions";
import { isLibraryKind, LIBRARY_KINDS } from "@/modules/library/types";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";

export const dynamic = "force-dynamic";
const tone = { draft: "grey", in_review: "violet", published: "mint", archived: "grey" } as const;

export default async function LibraryList({ params, searchParams }: PageProps<"/[lang]/studio/library/[kind]">) {
  const { lang, kind } = await params;
  if (!hasLocale(lang) || !isLibraryKind(kind)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.library as unknown as Record<string, string>;
  const rows = await listLibrary(profile, kind);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });

  return (
    <div className="space-y-6">
      <Link href={`/${lang}/studio`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.studio.title}</Link>
      <PageTitle title={t[`kind_${kind}`]} subtitle={t[`kindIntro_${kind}`]} />
      <nav className="flex flex-wrap gap-2 text-sm">
        {LIBRARY_KINDS.map((k) => (
          <Link key={k} href={`/${lang}/studio/library/${k}`} className={`rounded-xl border px-3 py-1.5 ${k === kind ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}>
            {t[`kind_${k}`]}
          </Link>
        ))}
      </nav>
      {sp.error === "create" && <Alert tone="error">{t.err_save}</Alert>}
      <form action={createLibraryItem.bind(null, lang, kind)}>
        <button className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">+ {t[`new_${kind}`]}</button>
      </form>
      <Card>
        {!rows.length ? (
          <p className="text-sm text-muted">{t.empty}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-3">{t.colTitle}</th>
                <th className="py-2 pr-3">{kind === "vocab" ? t.colWords : t.colDetail}</th>
                <th className="py-2 pr-3">{t.colStatus}</th>
                <th className="py-2 pr-3">{t.colAuthor}</th>
                <th className="py-2 pr-3">{t.colUpdated}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 pr-3">
                    <Link href={`/${lang}/studio/library/${kind}/${r.id}`} className="font-medium text-brand-700 hover:underline">{r.title || t.untitled}</Link>
                    {r.review_note && r.status === "draft" && <span className="ml-2 text-xs text-violet-500">• {t.hasNote}</span>}
                  </td>
                  <td className="py-2 pr-3 text-muted">{kind === "vocab" ? fmt(t.nWords, { n: r.detail }) : r.detail}</td>
                  <td className="py-2 pr-3"><Badge tone={tone[r.status]}>{t[`status_${r.status}`]}</Badge></td>
                  <td className="py-2 pr-3 text-muted">{r.author_name ?? "—"}</td>
                  <td className="py-2 pr-3 text-muted">{date.format(new Date(r.updated_at))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
