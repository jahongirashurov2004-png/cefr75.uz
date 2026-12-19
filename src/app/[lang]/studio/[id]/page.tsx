import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getStudioSet, isAdmin } from "@/modules/studio/queries";
import { PART_NAMES } from "@/modules/practice/types";
import { StudioEditor, type StudioText } from "@/components/studio/studio-editor";

export default async function StudioEditPage({ params }: PageProps<"/[lang]/studio/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  const full = profile ? await getStudioSet(profile, id) : null;
  if (!full) notFound();
  return (
    <div className="space-y-4">
      <Link href={`/${lang}/studio`} className="text-sm font-medium text-brand-700 hover:underline">
        ← {dict.studio.editor.back}
      </Link>
      <h1 className="text-2xl font-bold tracking-tight">{full.set.title || dict.studio.untitled}</h1>
      <StudioEditor
        key={full.status}
        lang={lang}
        id={id}
        initial={full.set}
        status={full.status}
        reviewNote={full.review_note}
        canEdit={full.canEdit}
        admin={isAdmin(profile!)}
        media={full.media}
        partName={PART_NAMES[full.set.exam_part] ?? full.set.exam_part}
        t={dict.studio as unknown as StudioText}
      />
    </div>
  );
}
