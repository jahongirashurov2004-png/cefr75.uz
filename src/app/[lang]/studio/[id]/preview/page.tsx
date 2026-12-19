import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getStudioSet } from "@/modules/studio/queries";
import { PART_FORMATS } from "@/modules/practice/content-format";
import { PART_NAMES, type Multi, type PracticeGroup } from "@/modules/practice/types";
import type { ItemKey } from "@/modules/practice/marking";
import { Badge } from "@/components/ui";
import { PracticeRunner } from "@/components/practice/practice-runner";

/** The set exactly as students will see it, marked in the browser with its own keys. Nothing is saved. */
export default async function StudioPreviewPage({ params }: PageProps<"/[lang]/studio/[id]/preview">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  const full = profile ? await getStudioSet(profile, id) : null;
  if (!full) notFound();
  const { set } = full;
  const rule = PART_FORMATS[set.exam_part]?.rule ?? null;

  const group: PracticeGroup = {
    id,
    skill: set.exam_part.startsWith("L") ? "listening" : "reading",
    exam_part: set.exam_part,
    level: set.level,
    title: set.title,
    instructions: set.instructions,
    stimulus: set.stimulus,
    transcript: null,
    audio_url: full.media.audio?.url ?? null,
    image_url: full.media.image?.url ?? null,
    play_count: 2,
    items: set.items.map((i) => ({ id: `q${i.number}`, number: i.number, task_type: i.task_type, stem: i.stem?.trim() || null, options: i.options ?? null })),
  };
  const keys: Record<string, ItemKey> = {};
  const explanations: Record<string, Multi | null> = {};
  for (const i of set.items) {
    keys[`q${i.number}`] = { correct_option: i.correct || null, accepted_answers: (i.accepted ?? []).filter(Boolean), word_limit_rule: i.task_type === "gap_fill_open" ? rule : null };
    explanations[`q${i.number}`] = i.explanation ?? null;
  }

  return (
    <div className="space-y-5">
      <Link href={`/${lang}/studio/${id}`} className="text-sm font-medium text-brand-700 hover:underline">
        ← {dict.studio.editor.backToEditor}
      </Link>
      <p className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm">{dict.studio.editor.previewBanner}</p>
      <div>
        <p className="text-sm font-semibold text-violet-500">{PART_NAMES[set.exam_part] ?? set.exam_part}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{set.title || dict.studio.untitled}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Badge>{set.level}</Badge>
          <Badge tone="grey">{dict.practice.label}</Badge>
        </div>
        {set.instructions.en && <p className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">{set.instructions.en}</p>}
      </div>
      <PracticeRunner
        group={group}
        lang={lang}
        explanationLang={lang === "ru" ? "ru" : lang === "en" ? "en" : "uz"}
        preview={{ keys, explanations, transcript: set.transcript }}
        t={dict.practice}
      />
    </div>
  );
}
