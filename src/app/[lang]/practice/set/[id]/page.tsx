import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getPracticeGroup, myAttemptCount } from "@/modules/practice/queries";
import { PART_NAMES } from "@/modules/practice/types";
import { Badge } from "@/components/ui";
import { PracticeRunner } from "@/components/practice/practice-runner";

export default async function PracticeSetPage({ params }: PageProps<"/[lang]/practice/set/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const [dict, profile, group] = await Promise.all([getDictionary(lang), getSessionProfile(), getPracticeGroup(id)]);
  if (!group || !profile) notFound();
  const previousAttempts = await myAttemptCount(profile.id, group.id);
  const instr = group.instructions as Record<string, string> | null;

  return (
    <div className="space-y-5">
      <Link href={`/${lang}/practice/${group.skill}`} className="text-sm font-medium text-brand-700 hover:underline">
        ← {dict.practice.back}
      </Link>
      <div>
        <p className="text-sm font-semibold text-violet-500">{PART_NAMES[group.exam_part] ?? group.exam_part}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{group.title}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {group.level && <Badge>{group.level}</Badge>}
          <Badge tone="grey">{dict.practice.label}</Badge>
        </div>
        {instr?.en && <p className="mt-4 rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">{instr.en}</p>}
      </div>
      <PracticeRunner group={group} lang={lang} explanationLang={lang === "ru" ? "ru" : lang === "en" ? "en" : "uz"} previousAttempts={previousAttempts} t={dict.practice} />
    </div>
  );
}
