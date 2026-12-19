import { fmt } from "@/i18n/get-dictionary";

/** 0, 0.5, 1 … max (two markers' marks are averaged, so halves exist). */
const steps = (max: number) => Array.from({ length: max * 2 + 1 }, (_, i) => i / 2);

export function MarkFields({ id, max, mark, comments, t }: { id: string; max: number; mark: number | null; comments: string | null; t: Record<string, string> }) {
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


export function MarkingGuide({ t }: { t: Record<string, string> }) {
  return (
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
  );
}
