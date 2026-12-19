import type { PracticeView } from "@/modules/wsp/queries";
import { Card } from "@/components/ui";
import { fill, SpeakingMaterial, wordState, wordTarget } from "@/components/mock/shared";

/** A sent or marked piece of practice: the student's work, and the marks and comments once marked. */
export function PracticeResult({ p, t }: { p: PracticeView; t: Record<string, string> }) {
  const marked = p.status === "marked";
  return (
    <div className="space-y-4">
      {p.estimate && (
        <Card>
          <p className="text-sm text-muted">{t.estimateTitle}</p>
          <p className="mt-1 text-4xl font-bold">
            {p.estimate.scaled}
            <span className="text-lg font-medium text-muted"> / 75</span>
          </p>
          <p className="text-sm text-muted">{fill(t.marksOf, { raw: p.estimate.raw, max: p.estimate.max })}</p>
        </Card>
      )}
      {p.writing &&
        p.writing.tasks
          .filter((x) => p.parts.includes(x.part))
          .map((task) => {
            const text = p.texts[task.id];
            const m = p.marks[task.id];
            return (
              <Card key={task.id}>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold">{fill(t.wTask, { n: task.part })}</h2>
                  <span className={`text-sm ${text && wordState(text.word_count, task) === "ok" ? "text-mint-600" : "text-danger-600"}`}>
                    {fill(t.wWords, { n: text?.word_count ?? 0 })} · {wordTarget(task, t)}
                  </span>
                  {marked && m?.mark !== null && m?.mark !== undefined && <span className="ml-auto rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{m.mark} / {task.max_mark}</span>}
                </div>
                <p className="mt-1 whitespace-pre-line text-xs text-muted">{task.instructions}</p>
                <div className="mt-3 whitespace-pre-line rounded-xl bg-surface p-4 text-[15px] leading-7">{text?.body?.trim() || <span className="text-muted">{t.noText}</span>}</div>
                {marked && m?.comments && (
                  <p className="mt-3 rounded-lg border border-mint-100 bg-mint-50 p-3 text-sm">
                    <span className="font-semibold">{t.markerComment}:</span> {m.comments}
                  </p>
                )}
              </Card>
            );
          })}
      {p.speaking &&
        p.speaking.tasks
          .filter((x) => p.parts.includes(x.part))
          .map((task) => {
            const m = p.marks[task.id];
            return (
              <Card key={task.id}>
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold">{fill(t.sPart, { n: task.part })}</h2>
                  {marked && m?.mark !== null && m?.mark !== undefined && <span className="ml-auto rounded-lg bg-brand-50 px-2 py-0.5 font-semibold text-brand-700">{m.mark} / {task.max_mark}</span>}
                </div>
                <div className="mt-3">
                  <SpeakingMaterial task={{ ...task, together: true }} qIndex={null} t={t} />
                </div>
                <div className="mt-3 space-y-2">
                  {task.recordings.map((r) => {
                    const a = p.recordings[`${task.id}:${r.index}`];
                    return (
                      <div key={r.index} className="flex flex-wrap items-center gap-3 text-sm">
                        <span className="w-48 shrink-0 text-muted">{task.together ? t.sAnswer : task.questions[r.index]?.text}</span>
                        {a?.url ? <audio controls preload="none" src={a.url} className="h-9 max-w-full" /> : <span className="text-danger-600">{t.noRecording}</span>}
                        {a?.seconds !== null && a?.seconds !== undefined && (
                          <span className="text-xs text-muted">
                            {Math.round(a.seconds)} s / {r.seconds} s
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
                {marked && m?.comments && (
                  <p className="mt-3 rounded-lg border border-mint-100 bg-mint-50 p-3 text-sm">
                    <span className="font-semibold">{t.markerComment}:</span> {m.comments}
                  </p>
                )}
              </Card>
            );
          })}
    </div>
  );
}
