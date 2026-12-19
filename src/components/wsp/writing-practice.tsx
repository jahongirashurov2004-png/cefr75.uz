"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { savePracticeWriting, submitPractice } from "@/modules/wsp/actions";
import { countWords } from "@/modules/exam/mock";
import type { WritingSetView } from "@/modules/exam/server";
import { fill, wordState, wordTarget } from "@/components/mock/shared";

/** Suggested minutes per task (official advice: Part 1 about 25 min, Part 2 about 35 min). */
const SUGGESTED: Record<string, number> = { "1.1": 10, "1.2": 15, "2": 35 };

export function WritingPractice({ lang, id, set, parts, initialTexts, t }: { lang: string; id: string; set: WritingSetView; parts: string[]; initialTexts: Record<string, string>; t: Record<string, string> }) {
  const tasks = set.tasks.filter((x) => parts.includes(x.part));
  const [idx, setIdx] = useState(0);
  const [texts, setTexts] = useState(initialTexts);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const [timerEnd, setTimerEnd] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [sending, startSend] = useTransition();
  const dirty = useRef(false);
  const latest = useRef(texts);

  useEffect(() => {
    latest.current = texts;
    if (!dirty.current) return;
    const h = setTimeout(async () => {
      setSave("saving");
      const r = await savePracticeWriting(id, latest.current).catch(() => ({ ok: false }));
      if (r.ok) dirty.current = false;
      setSave(r.ok ? "saved" : "failed");
    }, 2000);
    return () => clearTimeout(h);
  }, [texts, id]);

  useEffect(() => {
    if (!timerEnd) return;
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, [timerEnd]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const task = tasks[idx];
  const words = countWords(texts[task.id] ?? "");
  const st = wordState(words, task);
  const minutes = tasks.reduce((n, x) => n + SUGGESTED[x.part], 0);
  const left = timerEnd && now ? Math.max(0, timerEnd - now) : null;

  return (
    <div className="space-y-5">
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        {timerEnd ? (
          <span className={`rounded-lg px-3 py-1 font-mono text-lg font-bold tabular-nums ${left === 0 ? "bg-danger-50 text-danger-600" : "bg-brand-50 text-brand-700"}`}>
            {left === null ? "…" : left === 0 ? t.timeUp : `${Math.floor(left / 60000)}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}`}
          </span>
        ) : (
          <button
            onClick={() => {
              const n = Date.now();
              setNow(n);
              setTimerEnd(n + minutes * 60_000);
            }}
            className="rounded-lg border border-line px-3 py-1 text-sm hover:bg-brand-50"
          >
            ⏱ {fill(t.startTimer, { n: minutes })}
          </button>
        )}
        <span className={`text-xs ${save === "failed" ? "text-danger-600" : "text-muted"}`}>
          {save === "saving" ? t.saving : save === "saved" ? `✓ ${t.saved}` : save === "failed" ? t.saveFailed : t.draftNote}
        </span>
        <button
          disabled={sending}
          onClick={() => {
            if (confirm(t.sendConfirm)) startSend(async () => submitPractice(lang, id, latest.current));
          }}
          className="ml-auto rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {sending ? t.sending : t.send}
        </button>
      </div>

      {tasks.length > 1 && (
        <nav className="flex flex-wrap gap-2">
          {tasks.map((x, i) => (
            <button key={x.id} onClick={() => setIdx(i)} className={`rounded-xl border px-3 py-2 text-sm ${i === idx ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}>
              <span className="font-semibold">{fill(t.wTask, { n: x.part })}</span> <span className={i === idx ? "text-white/80" : "text-muted"}>{fill(t.wWords, { n: countWords(texts[x.id] ?? "") })}</span>
            </button>
          ))}
        </nav>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-4 lg:sticky lg:top-[calc(var(--hdr)+5rem)] lg:max-h-[calc(100dvh-var(--hdr)-6rem)] lg:overflow-y-auto">
          {task.part !== "2" ? (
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
          <details className="rounded-card border border-line bg-white p-4 text-sm shadow-sm">
            <summary className="cursor-pointer font-semibold">{t.checklistTitle}</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              {(task.part === "2" ? [t.check2a, t.check2b, t.check2c, t.check2d] : [t.check1a, task.part === "1.1" ? t.check1b : t.check1c, t.check1d]).map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </details>
        </div>

        <div className="space-y-3">
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm text-brand-700">
            <p className="font-semibold">{fill(t.wTask, { n: task.part })}</p>
            <p className="mt-1 whitespace-pre-line">{task.instructions}</p>
            <p className="mt-1 text-xs">{wordTarget(task, t)}</p>
          </div>
          <textarea
            key={task.id}
            aria-label={fill(t.wTask, { n: task.part })}
            value={texts[task.id] ?? ""}
            onChange={(e) => {
              dirty.current = true;
              const v = e.target.value;
              setTexts((x) => ({ ...x, [task.id]: v }));
            }}
            spellCheck={false}
            autoCorrect="off"
            maxLength={6000}
            rows={task.part === "1.1" ? 8 : 16}
            className="w-full rounded-card border border-line bg-white p-4 text-[15px] leading-7 shadow-sm focus:border-brand-500 focus:outline-none"
          />
          <p className={`text-sm ${st === "ok" ? "text-mint-600" : "text-danger-600"}`}>
            {fill(t.wWords, { n: words })} · {st === "low" ? t.wTooShort : st === "high" ? t.wTooLong : t.wGood}
          </p>
        </div>
      </div>
    </div>
  );
}
