import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getLibraryItem } from "@/modules/library/queries";
import { deleteLibraryItem } from "@/modules/library/actions";
import { isLibraryKind, type LibraryDoc } from "@/modules/library/types";
import { isAdmin } from "@/modules/studio/queries";
import { Alert, PageTitle } from "@/components/ui";
import { SpeakingEditor, WritingEditor } from "@/components/library/forms-ws";
import { GrammarEditor, VocabEditor } from "@/components/library/forms-gv";

export const dynamic = "force-dynamic";

export default async function LibraryItemPage({ params, searchParams }: PageProps<"/[lang]/studio/library/[kind]/[id]">) {
  const { lang, kind, id } = await params;
  if (!hasLocale(lang) || !isLibraryKind(kind) || !/^[a-z0-9_-]{1,80}$/.test(id)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const item = await getLibraryItem(profile, kind, id);
  if (!item) notFound();
  const t = { ...(dict.library as unknown as Record<string, string>), ...(dict.marking as unknown as Record<string, string>) };
  const common = {
    id,
    status: item.status,
    canEdit: item.canEdit,
    admin: isAdmin(profile),
    own: item.own,
    reviewNote: item.review_note,
    problems: item.problems,
    urls: item.urls,
    deleteAction: deleteLibraryItem.bind(null, lang, kind, id),
    t,
  };
  const d = item.doc as LibraryDoc[typeof kind];
  const title =
    kind === "writing" || kind === "speaking" ? (d as LibraryDoc["writing"]).title : ((d as LibraryDoc["grammar"]).title?.en ?? "");
  const preview =
    item.status === "published" && kind === "grammar" ? (
      <Link href={`/${lang}/grammar/${(d as LibraryDoc["grammar"]).slug}`} className="text-sm font-medium text-brand-700 hover:underline" target="_blank">{t.openAsStudent} ↗</Link>
    ) : item.status === "published" && kind === "vocab" ? (
      <Link href={`/${lang}/vocabulary/${id}`} className="text-sm font-medium text-brand-700 hover:underline" target="_blank">{t.openAsStudent} ↗</Link>
    ) : null;

  return (
    <div className="space-y-4">
      <Link href={`/${lang}/studio/library/${kind}`} className="text-sm font-medium text-brand-700 hover:underline">← {t[`kind_${kind}`]}</Link>
      <PageTitle title={title || t.untitled} subtitle={t[`kind_${kind}`]} />
      {sp.error === "in-mock" && <Alert tone="error">{t.err_in_mock}</Alert>}
      {kind === "writing" && <WritingEditor {...common} initial={d as LibraryDoc["writing"]} preview={preview} />}
      {kind === "speaking" && <SpeakingEditor {...common} initial={d as LibraryDoc["speaking"]} preview={preview} />}
      {kind === "grammar" && <GrammarEditor {...common} initial={d as LibraryDoc["grammar"]} preview={preview} />}
      {kind === "vocab" && <VocabEditor {...common} initial={d as LibraryDoc["vocab"]} preview={preview} />}
    </div>
  );
}
