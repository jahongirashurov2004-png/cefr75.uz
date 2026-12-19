import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getPractice } from "@/modules/wsp/queries";
import { savePracticeMarks } from "@/modules/marking/actions";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";
import { fill, SpeakingMaterial, wordState, wordTarget } from "@/components/mock/shared";
import { MarkFields, MarkingGuide } from "@/components/marking/mark-fields";

export const dynamic = "force-dynamic";

export default async function MarkPracticePage({ params, searchParams }: PageProps<"/[lang]/teacher/marking/practice/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const p = await getPractice(profile, id, "marker");
  if (!p) notFound();
  const t = dict.marking as unknown as Record<string, string>;
  const mt = { ...(dict.mock as unknown as Record<string, string>), ...(dict.wsp as unknown as Record<string, string>) };
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const set = p.writing ?? p.speaking;

  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher/marking`} className="text-sm font-medium text-brand-700 hover:underline">← {t.title}</Link>
      <PageTitle title={`${p.student} · ${set?.title ?? ""}`} subtitle={`${p.skill === "writing" ? mt.writing : mt.speaking} · ${t.practiceLabel} · ${p.submitted_at ? date.format(new Date(p.submitted_at)) : ""}`} />
      {sp.saved && <Alert tone="success">{t.savedDraft}</Alert>}
      {sp.error === "missing" && <Alert tone="error">{t.errMissing}</Alert>}
      {sp.error === "mark" && <Alert tone="error">{t.errMark}</Alert>}
      {sp.error === "save" && <Alert tone="error">{t.errSave}</Alert>}
      {p.status === "marked" && <Alert>{t.alreadyMarkedPractice}</Alert>}
      <MarkingGuide t={t} />

      <form action={savePracticeMarks.bind(null, lang, id)} className="space-y-4">
        {p.writing && (
          <Card>
            {p.parts.some((x) => x !== "2") && (
              <>
                <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">{mt.wPart1}</p>
                {p.writing.context && <p className="mt-2 text-sm">{p.writing.context}</p>}
                {p.writing.input_text && <div className="mt-2 whitespace-pre-line rounded-xl bg-surface p-3 text-sm leading-6">{p.writing.input_text}</div>}
              </>
            )}
            {p.parts.includes("2") && p.writing.discussion_question && (
              <>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-violet-500">{mt.wPart2}</p>
                <p className="mt-1 whitespace-pre-line text-sm">{p.writing.discussion_question}</p>
              </>
            )}
          </Card>
        )}
        {p.writing?.tasks
          .filter((x) => p.parts.includes(x.part))
          .map((task) => {
            const text = p.texts[task.id];
            const m = p.marks[task.id];
            const words = text?.word_count ?? 0;
            return (
              <Card key={task.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold">{fill(mt.wTask, { n: task.part })}</h3>
                  {task.register && <Badge tone="grey">{t[`reg_${task.register}`] ?? task.register}</Badge>}
                  <span className={`ml-auto text-sm ${wordState(words, task) === "ok" ? "text-mint-600" : "text-danger-600"}`}>
                    {fill(mt.wWords, { n: words })} · {wordTarget(task, mt)}
                  </span>
                </div>
                <p className="mt-1 whitespace-pre-line text-xs text-muted">{task.instructions}</p>
                <div className="mt-3 whitespace-pre-line rounded-xl border border-line p-4 text-[15px] leading-7">{text?.body?.trim() || <span className="text-muted">{mt.noText}</span>}</div>
                <div className="mt-3">
                  <MarkFields id={task.id} max={task.max_mark} mark={m?.mark ?? null} comments={m?.comments ?? null} t={t} />
                </div>
              </Card>
            );
          })}
        {p.speaking?.tasks
          .filter((x) => p.parts.includes(x.part))
          .map((task) => {
            const m = p.marks[task.id];
            return (
              <Card key={task.id}>
                <h3 className="font-semibold">{fill(mt.sPart, { n: task.part })}</h3>
                <div className="mt-3">
                  <SpeakingMaterial task={{ ...task, together: true }} qIndex={null} t={mt} />
                </div>
                <div className="mt-3 space-y-2">
                  {task.recordings.map((r) => {
                    const a = p.recordings[`${task.id}:${r.index}`];
                    return (
                      <div key={r.index} className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="w-48 shrink-0 text-muted">{task.together ? mt.sAnswer : task.questions[r.index]?.text}</span>
                        {a?.url ? <audio controls preload="none" src={a.url} className="h-9 max-w-full" /> : <span className="text-danger-600">{mt.noRecording}</span>}
                        {a?.seconds !== null && a?.seconds !== undefined && (
                          <span className="text-xs text-muted">
                            {Math.round(a.seconds)} s / {r.seconds} s
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3">
                  <MarkFields id={task.id} max={task.max_mark} mark={m?.mark ?? null} comments={m?.comments ?? null} t={t} />
                </div>
              </Card>
            );
          })}
        <div className="sticky bottom-3 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
          {p.status !== "marked" && (
            <button name="intent" value="draft" className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-surface">
              {t.saveDraft}
            </button>
          )}
          <button name="intent" value="final" className="rounded-xl bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700">
            {p.status === "marked" ? t.saveChanges : t.finish}
          </button>
          <span className="text-xs text-muted">{t.finishHelpPractice}</span>
        </div>
      </form>
    </div>
  );
}
