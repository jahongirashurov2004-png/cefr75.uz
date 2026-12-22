import Link from "next/link";
import { fmt } from "@/i18n/get-dictionary";
import type { MyPracticeRow, PracticeSetCard, PracticeSkill } from "@/modules/wsp/queries";
import { startPractice } from "@/modules/wsp/actions";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";
import { MarkerNote } from "@/components/marking/marker-note";

/** The Writing or Speaking practice centre: open sets to practise, and the student's own work. */
export function PracticeHome({ lang, skill, sets, mine, t, error, date, teachers }: { teachers: string[]; lang: string; skill: PracticeSkill; sets: PracticeSetCard[]; mine: MyPracticeRow[]; t: Record<string, string>; error?: string; date: Intl.DateTimeFormat }) {
  const statusBadge = (r: MyPracticeRow) =>
    r.status === "draft" ? <Badge tone="grey">{t.statusDraft}</Badge> : r.status === "submitted" ? <Badge tone="violet">{t.statusSent}</Badge> : <Badge tone="mint">{t.statusMarked}</Badge>;
  return (
    <div className="space-y-6">
      <PageTitle title={skill === "writing" ? t.writingTitle : t.speakingTitle} subtitle={skill === "writing" ? t.writingIntro : t.speakingIntro} />
      <MarkerNote teachers={teachers} t={{ markedByTeacher: t.markedByTeacher, markedByTeam: t.markedByTeam }} />
      {error === "parts" && <Alert tone="error">{t.errParts}</Alert>}

      {mine.length > 0 && (
        <Card>
          <h2 className="font-semibold">{t.myWork}</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {mine.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="text-muted">{date.format(new Date(r.submitted_at ?? r.created_at))}</span> · <span className="font-medium">{r.title}</span> · {r.parts.map((p) => fmt(t.partShort, { n: p })).join(", ")}
                </span>
                <span className="flex items-center gap-2">
                  {statusBadge(r)}
                  <Link href={`/${lang}/practice/${skill}/${r.id}`} className="font-medium text-brand-700 hover:underline">
                    {r.status === "draft" ? t.continue : t.open}
                  </Link>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">{t.chooseSet}</h2>
        {!sets.length && <p className="text-sm text-muted">{t.noSets}</p>}
        <div className="grid gap-4 md:grid-cols-2">
          {sets.map((s) => (
            <form key={s.id} id={`set-${s.id}`} action={startPractice.bind(null, lang, skill, s.id)} className="scroll-mt-32 rounded-card border border-line bg-white p-4 shadow-sm target:border-brand-500 target:ring-4 target:ring-brand-100">
              <p className="font-semibold">{s.title}</p>
              {s.level && <p className="text-xs text-violet-500">{s.level}</p>}
              <fieldset className="mt-3 space-y-1 text-sm">
                <legend className="mb-1 text-xs text-muted">{t.whichParts}</legend>
                {s.parts.map((p) => (
                  <label key={p.part} className="flex items-center gap-2">
                    <input type="checkbox" name="parts" value={p.part} defaultChecked className="accent-brand-600" />
                    {fmt(skill === "writing" ? t.wPartLabel : t.sPartLabel, { n: p.part })}
                    {p.detail && <span className="text-muted">({fmt(t.wordsShort, { n: p.detail })})</span>}
                  </label>
                ))}
              </fieldset>
              <button className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">{t.start}</button>
            </form>
          ))}
        </div>
      </section>
    </div>
  );
}
