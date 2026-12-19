import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { currentSection } from "@/modules/exam/mock";
import { getOwnAttempt, loadSection, playsUsed, refreshAttempt, savedAnswers, serverNow } from "@/modules/exam/server";
import { MockRunner } from "@/components/mock/mock-runner";

export const dynamic = "force-dynamic";

export default async function MockAttemptPage({ params }: PageProps<"/[lang]/mock/attempt/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const found = await getOwnAttempt(profile, id);
  if (!found) notFound();
  const attempt = await refreshAttempt(found); // finishes sections whose time ran out
  if (attempt.status !== "in_progress") redirect(`/${lang}/mock/result/${id}`);
  const skill = currentSection(attempt.state)!;
  const sec = attempt.state.sections[skill]!;
  const [groups, answers, plays] = await Promise.all([loadSection(attempt.composition, skill), savedAnswers(id), playsUsed(id)]);
  const t = dict.mock;
  const label = skill === "listening" ? t.listening : t.reading;
  const isLast = attempt.state.order[attempt.state.order.length - 1] === skill;
  const ids = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-violet-500">{attempt.form_title}</p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">{label}</h1>
        {skill === "listening" && attempt.state.timed && <p className="mt-1 text-sm text-muted">{t.transferNote}</p>}
      </div>
      <MockRunner
        key={skill}
        lang={lang}
        attemptId={id}
        skill={skill}
        sectionLabel={label}
        timed={attempt.state.timed}
        deadline={sec.deadline}
        serverNow={serverNow()}
        groups={groups}
        initialAnswers={Object.fromEntries(Object.entries(answers).filter(([k]) => ids.has(k)))}
        plays={plays}
        isLast={isLast}
        t={t as unknown as Record<string, string>}
        pt={dict.practice}
      />
    </div>
  );
}
