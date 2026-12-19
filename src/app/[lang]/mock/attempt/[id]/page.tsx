import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { currentSection, isObjective, isWaiting } from "@/modules/exam/mock";
import { getOwnAttempt, loadSection, loadSpeaking, loadWriting, playsUsed, recordedQuestions, refreshAttempt, savedAnswers, savedWriting, serverNow } from "@/modules/exam/server";
import { skipSpeaking, startSpeaking } from "@/modules/exam/actions";
import { MockRunner } from "@/components/mock/mock-runner";
import { WritingRunner } from "@/components/mock/writing-runner";
import { SpeakingRunner } from "@/components/mock/speaking-runner";
import { SpeakingStart } from "@/components/mock/speaking-start";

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
  const t = dict.mock;
  const tx = t as unknown as Record<string, string>;
  const isLast = attempt.state.order[attempt.state.order.length - 1] === skill;
  const label = t[skill];
  const header = (
    <div>
      <p className="text-sm font-semibold text-violet-500">{attempt.form_title}</p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight">{label}</h1>
      {skill === "listening" && attempt.state.timed && <p className="mt-1 text-sm text-muted">{t.transferNote}</p>}
    </div>
  );

  if (skill === "writing") {
    const [set, texts] = await Promise.all([loadWriting(attempt.composition.W ?? ""), savedWriting(id)]);
    if (!set) notFound();
    return (
      <div className="space-y-4">
        {header}
        <WritingRunner lang={lang} attemptId={id} set={set} timed={attempt.state.timed} deadline={sec.deadline} serverNow={serverNow()} initialTexts={texts} isLast={isLast} t={tx} />
      </div>
    );
  }

  if (skill === "speaking") {
    if (isWaiting(attempt.state, "speaking")) {
      return (
        <div className="space-y-4">
          {header}
          <SpeakingStart startAction={startSpeaking.bind(null, lang, id)} skipAction={skipSpeaking.bind(null, lang, id)} canSkip t={tx} />
        </div>
      );
    }
    const [set, recorded] = await Promise.all([loadSpeaking(attempt.composition.S ?? ""), recordedQuestions(id)]);
    if (!set) notFound();
    return (
      <div className="space-y-4">
        {header}
        <SpeakingRunner lang={lang} attemptId={id} set={set} deadline={sec.deadline} serverNow={serverNow()} recorded={recorded} t={tx} />
      </div>
    );
  }

  if (!isObjective(skill)) notFound();
  const [groups, answers, plays] = await Promise.all([loadSection(attempt.composition, skill), savedAnswers(id), playsUsed(id)]);
  const ids = new Set(groups.flatMap((g) => g.items.map((i) => i.id)));

  return (
    <div className="space-y-4">
      {header}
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
        t={tx}
        pt={dict.practice}
      />
    </div>
  );
}
