import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getMarkingAttempt } from "@/modules/marking/queries";
import { saveMarks } from "@/modules/marking/actions";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";
import { fill, SpeakingMaterial, wordState, wordTarget } from "@/components/mock/shared";

/** 0, 0.5, 1 … max (two markers' marks are averaged, so halves exist). */
const steps = (max: number) => Array.from({ length: max * 2 + 1 }, (_, i) => i / 2);

function MarkFields({ id, max, mark, comments, t }: { id: string; max: number; mark: number | null; comments: string | null; t: Record<string, string> }) {
  return (
    <div className="grid gap-3 rounded-xl border border-brand-100 bg-brand-50 p-3 sm:grid-cols-[10rem_1fr]">
      <label className="text-sm">
        <span className="font-semibold">{fmt(t.markOf, { max })}</span>
        <select name={`m:${id}`} defaultValue={mark ?? ""} className="mt-1 block w-full rounded-lg border border-line bg-white px-2 py-1.5">
          <option value="">—</option>
          {steps(max).map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label className="text-sm">
        <span className="font-semibold">{t.comment}</span>
        <textarea name={`c:${id}`} defaultValue={comments ?? ""} rows={3} maxLength={3000} placeholder={t.commentHint} className="mt-1 block w-full rounded-lg border border-line bg-white px-2 py-1.5" />
      </label>
    </div>
  );
}

export default async function MarkAttemptPage({ params, searchParams }: PageProps<"/[lang]/teacher/marking/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const a = await getMarkingAttempt(profile, id);
  if (!a) notFound();
  const t = dict.marking as unknown as Record<string, string>;
  const mt = dict.mock as unknown as Record<string, string>;
  const { work } = a;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const r = a.result;

  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher/marking`} className="text-sm font-medium text-brand-700 hover:underline">← {t.title}</Link>
      <PageTitle title={`${a.student} · ${a.title}`} subtitle={`${a.submitted_at ? date.format(new Date(a.submitted_at)) : ""}${a.mode === "practice" ? ` · ${mt.untimedNote}` : ""}`} />
      {sp.saved && <Alert tone="success">{t.savedDraft}</Alert>}
      {sp.error === "missing" && <Alert tone="error">{t.errMissing}</Alert>}
      {sp.error === "mark" && <Alert tone="error">{t.errMark}</Alert>}
      {sp.error === "save" && <Alert tone="error">{t.errSave}</Alert>}
      {a.status === "marked" && <Alert>{t.alreadyMarked}</Alert>}

      {r && (r.listening_score !== null || r.reading_score !== null) && (
        <p className="text-sm text-muted">
          {r.listening_score !== null && `${mt.listening}: ${Number(r.listening_score)} · `}
          {r.reading_score !== null && `${mt.reading}: ${Number(r.reading_score)}`}
        </p>
      )}

      <details className="rounded-card border border-line bg-white p-4 shadow-sm">
        <summary className="cursor-pointer font-semibold">{t.guideTitle}</summary>
        <div className="mt-3 space-y-2 text-sm leading-6">
          <p>{t.guidePrinciple}</p>
          <p>{t.guideCriteriaW}</p>
          <p>{t.guideCriteriaS}</p>
          <ul className="list-disc space-y-1 pl-5">
            <li>{t.guideW}</li>
            <li>{t.guideS}</li>
          </ul>
          <p className="text-xs text-muted">{t.guideNote}</p>
        </div>
      </details>

      <form action={saveMarks.bind(null, lang, id)} className="space-y-6">
        {work.writingSet && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold">{mt.writing}</h2>
            <Card>
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">{mt.wPart1}</p>
              {work.writingSet.context && <p className="mt-2 text-sm">{work.writingSet.context}</p>}
              {work.writingSet.input_text && <div className="mt-2 whitespace-pre-line rounded-xl bg-surface p-3 text-sm leading-6">{work.writingSet.input_text}</div>}
              {work.writingSet.discussion_question && (
                <>
                  <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-violet-500">{mt.wPart2}</p>
                  <p className="mt-1 whitespace-pre-line text-sm">{work.writingSet.discussion_question}</p>
                </>
              )}
            </Card>
            {work.writing.map((w) => {
              const words = w.submission?.word_count ?? 0;
              const st = wordState(words, w.task);
              return (
                <Card key={w.task.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{fill(mt.wTask, { n: w.task.part })}</h3>
                    {w.task.register && <Badge tone="grey">{t[`reg_${w.task.register}`] ?? w.task.register}</Badge>}
                    <span className={`ml-auto text-sm ${st === "ok" ? "text-mint-600" : "text-danger-600"}`}>
                      {fill(mt.wWords, { n: words })} · {wordTarget(w.task, mt)}
                    </span>
                  </div>
                  <p className="mt-1 whitespace-pre-line text-xs text-muted">{w.task.instructions}</p>
                  <div className="mt-3 whitespace-pre-line rounded-xl border border-line p-4 text-[15px] leading-7">{w.submission?.body?.trim() || <span className="text-muted">{mt.noText}</span>}</div>
                  <div className="mt-3">
                    <MarkFields id={w.task.id} max={w.task.max_mark} mark={w.mark} comments={w.comments} t={t} />
                  </div>
                </Card>
              );
            })}
          </section>
        )}

        {work.speakingSet && (
          <section className="space-y-4">
            <h2 className="text-lg font-bold">{mt.speaking}</h2>
            {work.speaking.map((s) => (
              <Card key={s.task.id}>
                <h3 className="font-semibold">{fill(mt.sPart, { n: s.task.part })}</h3>
                <div className="mt-3">
                  <SpeakingMaterial task={{ ...s.task, together: true }} qIndex={null} t={mt} />
                </div>
                <div className="mt-3 space-y-2">
                  {s.task.recordings.map((rec) => {
                    const audio = s.audio.find((x) => x.index === rec.index);
                    return (
                      <div key={rec.index} className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="w-48 shrink-0 text-muted">{s.task.together ? mt.sAnswer : s.task.questions[rec.index]?.text}</span>
                        {audio?.url ? (
                          <audio controls preload="none" src={audio.url} className="h-9 max-w-full" />
                        ) : (
                          <span className="text-danger-600">{mt.noRecording}</span>
                        )}
                        {audio?.seconds !== null && audio?.seconds !== undefined && (
                          <span className="text-xs text-muted">
                            {Math.round(audio.seconds)} s / {rec.seconds} s
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3">
                  <MarkFields id={s.task.id} max={s.task.max_mark} mark={s.mark} comments={s.comments} t={t} />
                </div>
              </Card>
            ))}
          </section>
        )}

        <div className="sticky bottom-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
          {a.status !== "marked" && (
            <button name="intent" value="draft" className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-surface">
              {t.saveDraft}
            </button>
          )}
          <button name="intent" value="final" className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            {a.status === "marked" ? t.saveChanges : t.finish}
          </button>
          <span className="text-xs text-muted">{t.finishHelp}</span>
        </div>
      </form>
    </div>
  );
}
