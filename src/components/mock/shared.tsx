import type { SpeakingTaskView } from "@/modules/exam/server";

/** Helpers shared by the exam screens, the result page and the marking page (server and browser). */
export const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Word target as shown on the official paper: "about 50 words" or "120–150 words". */
export function wordTarget(t: { min_words: number | null; max_words: number | null }, tx: Record<string, string>): string {
  if (t.min_words && t.max_words && t.min_words !== t.max_words) return fill(tx.wRange, { min: t.min_words, max: t.max_words });
  const n = t.max_words ?? t.min_words;
  return n ? fill(tx.wAbout, { n }) : "";
}

/** Below the range, inside it, or above it (an "about 50" task allows ±20%). */
export function wordState(words: number, t: { min_words: number | null; max_words: number | null }): "low" | "ok" | "high" {
  const about = !t.min_words || !t.max_words || t.min_words === t.max_words;
  const target = t.max_words ?? t.min_words ?? 0;
  const lo = about ? Math.floor(target * 0.8) : t.min_words!;
  const hi = about ? Math.ceil(target * 1.2) : t.max_words!;
  if (!target) return "ok";
  return words < lo ? "low" : words > hi ? "high" : "ok";
}

/** Instructions for each official part (exam content stays in English). */
export function partInstructions(task: SpeakingTaskView, t: Record<string, string>): string {
  return { "1.1": t.sP11, "1.2": t.sP12, "2": t.sP2, "3": t.sP3 }[task.part] ?? "";
}

export function SpeakingMaterial({ task, qIndex, t }: { task: SpeakingTaskView; qIndex: number | null; t: Record<string, string> }) {
  return (
    <div className="space-y-4">
      {task.images.length > 0 && (
        <div className={`grid gap-3 ${task.images.length > 1 ? "sm:grid-cols-2" : ""}`}>
          {task.images.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt={fill(t.sPicture, { n: i + 1 })} className="w-full rounded-xl border border-line bg-surface object-cover" />
          ))}
        </div>
      )}
      {task.together ? (
        task.for_against ? (
          <div className="rounded-xl border border-line bg-white p-4">
            <p className="text-center font-semibold">{task.for_against.statement}</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div className="rounded-lg bg-mint-50 p-3">
                <p className="text-xs font-bold uppercase text-mint-600">{t.sFor}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{task.for_against.for.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
              <div className="rounded-lg bg-danger-50 p-3">
                <p className="text-xs font-bold uppercase text-danger-600">{t.sAgainst}</p>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">{task.for_against.against.map((x) => <li key={x}>{x}</li>)}</ul>
              </div>
            </div>
            {task.questions.map((q) => (
              <p key={q.text} className="mt-3 text-sm font-medium">{q.text}</p>
            ))}
          </div>
        ) : (
          <ul className="space-y-2 rounded-xl border border-line bg-white p-4 text-[15px] font-medium">
            {task.questions.map((q) => (
              <li key={q.text}>• {q.text}</li>
            ))}
          </ul>
        )
      ) : (
        qIndex !== null && <p className="rounded-xl border border-line bg-white p-4 text-lg font-semibold">{task.questions[qIndex]?.text}</p>
      )}
    </div>
  );
}

