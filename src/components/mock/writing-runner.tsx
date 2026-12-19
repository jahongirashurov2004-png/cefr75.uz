"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishMockSection, saveMockWriting } from "@/modules/exam/actions";
import { countWords } from "@/modules/exam/mock";
import type { WritingSetView } from "@/modules/exam/server";
import { mmss, useExamClock } from "./use-exam-clock";
import { fill, wordState, wordTarget } from "./shared";

type Save = "idle" | "saving" | "saved" | "failed";

export function WritingRunner({
  lang,
  attemptId,
  set,
  timed,
  deadline,
  serverNow,
  initialTexts,
  isLast,
  t,
}: {
  lang: string;
  attemptId: string;
  set: WritingSetView;
  timed: boolean;
  deadline: string | null;
  serverNow: number;
  initialTexts: Record<string, string>;
  isLast: boolean;
  t: Record<string, string>;
}) {
  const [texts, setTexts] = useState<Record<string, string>>(initialTexts);
  const [idx, setIdx] = useState(0);
  const [save, setSave] = useState<Save>("idle");
  const [finishing, startFinish] = useTransition();
  const dirty = useRef(false);
  const finished = useRef(false);
  const latest = useRef(texts);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    startFinish(async () => {
      await finishMockSection(lang, attemptId, {}, latest.current);
    });
  }, [lang, attemptId]);

  const remaining = useExamClock(timed ? deadline : null, serverNow, finish);

  // Autosave 2 s after the last keystroke.
  useEffect(() => {
    latest.current = texts;
    if (!dirty.current) return;
    const h = setTimeout(async () => {
      setSave("saving");
      const r = await saveMockWriting(attemptId, latest.current).catch(() => ({ ok: false, reason: "invalid" as const }));
      if (r.ok) {
        dirty.current = false;
        setSave("saved");
      } else if (r.reason === "time") finish();
      else setSave("failed");
    }, 2000);
    return () => clearTimeout(h);
  }, [texts, attemptId, finish]);

  // Warn before closing the tab with unsaved text.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current && !finished.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  if (finishing || (remaining !== null && remaining <= 0)) {
    return <p className="rounded-card border border-line bg-white p-6 text-center text-sm">{t.wSubmitting}</p>;
  }

  const task = set.tasks[idx];
  const partOne = task.part !== "2";
  const words = countWords(texts[task.id] ?? "");
  const state = wordState(words, task);
  const low = remaining !== null && remaining < 5 * 60_000;

  return (
    <div className="space-y-5">
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="font-semibold">{t.writing}</span>
        <span className={`rounded-lg px-3 py-1 font-mono text-lg font-bold tabular-nums ${low ? "bg-danger-50 text-danger-600" : "bg-brand-50 text-brand-700"}`}>
          {timed ? mmss(remaining) : t.untimed}
        </span>
        <span className={`text-xs ${save === "failed" ? "text-danger-600" : "text-muted"}`}>
          {save === "saving" ? t.saving : save === "saved" ? `✓ ${t.saved}` : save === "failed" ? t.saveFailed : ""}
        </span>
        <button
          onClick={() => {
            if (confirm(t.finishConfirm)) finish();
          }}
          className="ml-auto rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {isLast ? t.finishLast : fill(t.finish, { section: t.writing })}
        </button>
      </div>

      {timed && <p className="text-sm text-muted">{t.wTiming}</p>}

      <nav className="flex flex-wrap gap-2" aria-label={t.writing}>
        {set.tasks.map((tk, i) => (
          <button
            key={tk.id}
            onClick={() => setIdx(i)}
            className={`rounded-xl border px-3 py-2 text-sm ${i === idx ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}
          >
            <span className="font-semibold">{fill(t.wTask, { n: tk.part })}</span>{" "}
            <span className={i === idx ? "text-white/80" : "text-muted"}>{fill(t.wWords, { n: countWords(texts[tk.id] ?? "") })}</span>
          </button>
        ))}
      </nav>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 lg:sticky lg:top-[calc(var(--hdr)+5rem)] lg:max-h-[calc(100dvh-var(--hdr)-6rem)] lg:overflow-y-auto">
          {partOne ? (
            <div className="rounded-card border border-line bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">{t.wPart1}</p>
              {set.context && <p className="mt-2 text-sm leading-6">{set.context}</p>}
              {set.input_text && <div className="mt-3 whitespace-pre-line rounded-xl border border-line bg-surface p-4 text-sm leading-6">{set.input_text}</div>}
            </div>
          ) : (
            <div className="rounded-card border border-line bg-white p-5 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-violet-500">{t.wPart2}</p>
              {set.discussion_question && <p className="mt-2 whitespace-pre-line text-sm leading-6">{set.discussion_question}</p>}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
            <p className="font-semibold">{fill(t.wTask, { n: task.part })}</p>
            <p className="mt-1 whitespace-pre-line">{task.instructions}</p>
            <p className="mt-1 text-xs">{wordTarget(task, t)}</p>
          </div>
          <label className="sr-only" htmlFor={`w-${task.id}`}>
            {fill(t.wTask, { n: task.part })}
          </label>
          <textarea
            id={`w-${task.id}`}
            key={task.id}
            value={texts[task.id] ?? ""}
            onChange={(e) => {
              dirty.current = true;
              const v = e.target.value;
              setTexts((x) => ({ ...x, [task.id]: v }));
            }}
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="sentences"
            autoComplete="off"
            maxLength={6000}
            rows={task.part === "1.1" ? 8 : 16}
            className="w-full rounded-card border border-line bg-white p-4 text-[15px] leading-7 shadow-sm focus:border-brand-500 focus:outline-none"
          />
          <div className="flex items-center justify-between text-sm">
            <span className={state === "ok" ? "text-mint-600" : "text-danger-600"}>
              {fill(t.wWords, { n: words })} · {state === "low" ? t.wTooShort : state === "high" ? t.wTooLong : t.wGood}
            </span>
            <span className="flex gap-2">
              <button disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="rounded-xl border border-line bg-white px-3 py-1.5 font-semibold hover:bg-brand-50 disabled:opacity-40">
                ←
              </button>
              <button disabled={idx === set.tasks.length - 1} onClick={() => setIdx(idx + 1)} className="rounded-xl border border-line bg-white px-3 py-1.5 font-semibold hover:bg-brand-50 disabled:opacity-40">
                →
              </button>
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
