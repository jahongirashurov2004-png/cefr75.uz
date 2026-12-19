import type { markedWork } from "@/modules/exam/server";
import type { MockSkill } from "@/modules/exam/mock";
import { Card } from "@/components/ui";
import { fill, SpeakingMaterial, wordState, wordTarget } from "./shared";

export type MarkedWork = Awaited<ReturnType<typeof markedWork>>;

/** The student's texts and recordings, with the marker's marks and comments once marking is finished. */
export function MarkedWorkView({ work, pending, t }: { work: MarkedWork; pending: MockSkill[]; t: Record<string, string> }) {
  const showW = !pending.includes("writing");
  const showS = !pending.includes("speaking");
  return (
    <div className="space-y-4">
      {work.writingSet && (
        <Card>
          <h2 className="font-semibold">{t.yourWriting}</h2>
          <div className="mt-3 space-y-3">
            {work.writing.map((w) => (
              <details key={w.task.id} className="rounded-xl border border-line p-3" open={showW && !!w.comments}>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{fill(t.wTask, { n: w.task.part })}</span>
                  <span className="text-muted">
                    · {fill(t.wWords, { n: w.submission?.word_count ?? 0 })} ({wordTarget(w.task, t)})
                  </span>
                  {showW && w.mark !== null && <span className="ml-auto rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{w.mark} / {w.task.max_mark}</span>}
                </summary>
                <p className="mt-2 whitespace-pre-line text-xs text-muted">{w.task.instructions}</p>
                <div className="mt-2 whitespace-pre-line rounded-lg bg-surface p-3 text-sm leading-6">{w.submission?.body?.trim() || <span className="text-muted">{t.noText}</span>}</div>
                {w.submission && wordState(w.submission.word_count, w.task) !== "ok" && (
                  <p className="mt-1 text-xs text-danger-600">{wordState(w.submission.word_count, w.task) === "low" ? t.wTooShort : t.wTooLong}</p>
                )}
                {showW && w.comments && (
                  <p className="mt-2 rounded-lg border border-mint-100 bg-mint-50 p-3 text-sm">
                    <span className="font-semibold">{t.markerComment}:</span> {w.comments}
                  </p>
                )}
              </details>
            ))}
          </div>
        </Card>
      )}

      {work.speakingSet && (
        <Card>
          <h2 className="font-semibold">{t.yourSpeaking}</h2>
          <div className="mt-3 space-y-3">
            {work.speaking.map((sp) => (
              <details key={sp.task.id} className="rounded-xl border border-line p-3" open={showS && !!sp.comments}>
                <summary className="flex cursor-pointer flex-wrap items-center gap-2 text-sm">
                  <span className="font-semibold">{fill(t.sPart, { n: sp.task.part })}</span>
                  <span className="text-muted">· {fill(t.sRecordings, { n: sp.audio.length, of: sp.task.recordings.length })}</span>
                  {showS && sp.mark !== null && <span className="ml-auto rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{sp.mark} / {sp.task.max_mark}</span>}
                </summary>
                <div className="mt-3 space-y-3">
                  <SpeakingMaterial task={{ ...sp.task, together: true }} qIndex={null} t={t} />
                  {sp.task.recordings.map((r) => {
                    const a = sp.audio.find((x) => x.index === r.index);
                    return (
                      <div key={r.index} className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="w-40 shrink-0 text-muted">{sp.task.together ? t.sAnswer : sp.task.questions[r.index]?.text}</span>
                        {a?.url ? (
                          <audio controls preload="none" src={a.url} className="h-9 max-w-full" />
                        ) : (
                          <span className="text-danger-600">{t.noRecording}</span>
                        )}
                        {a?.seconds !== null && a?.seconds !== undefined && <span className="text-xs text-muted">{Math.round(a.seconds)} s / {r.seconds} s</span>}
                      </div>
                    );
                  })}
                  {showS && sp.comments && (
                    <p className="rounded-lg border border-mint-100 bg-mint-50 p-3 text-sm">
                      <span className="font-semibold">{t.markerComment}:</span> {sp.comments}
                    </p>
                  )}
                </div>
              </details>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
