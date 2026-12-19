"use client";

import { useMemo, useState, useTransition } from "react";
import { submitPractice } from "@/modules/practice/actions";
import { scoreAll, type ItemKey } from "@/modules/practice/marking";
import { REVEAL_AFTER_ATTEMPTS, TFNI_OPTIONS, type ItemFeedback, type Multi, type PracticeGroup, type PracticeItem, type PracticeResult } from "@/modules/practice/types";
import { AudioPlayer } from "./audio-player";

export type RunnerText = {
  submit: string;
  submitting: string;
  tryAgain: string;
  score: string;
  correctAnswer: string;
  yourAnswer: string;
  noAnswer: string;
  wordLimit: string;
  explanation: string;
  transcript: string;
  answered: string;
  explainIn: string;
  error: string;
  playsLeft: string;
  play: string;
  practiceMode: string;
  examMode: string;
  modeHint: string;
  attempt: string;
  hiddenNote: string;
  fixAnswers: string;
  revealedNote: string;
  startOver: string;
  tabText: string;
  tabQuestions: string;
  showExplanation: string;
  hideExplanation: string;
  explanationLater: string;
  showHint: string;
  hideHint: string;
  modeLocked: string;
};

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

function pick(m: Multi | null | undefined, lang: string): string {
  if (!m) return "";
  return (m as Record<string, string | undefined>)[lang] ?? m.en ?? m.uz ?? m.ru ?? "";
}

export function Passage({ text }: { text: string }) {
  return (
    <div className="space-y-3 text-[15px] leading-7 text-ink">
      {text.split(/\n\s*\n/).map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

export function PracticeRunner({
  group,
  explanationLang,
  previousAttempts = 0,
  preview,
  t,
}: {
  group: PracticeGroup;
  /** Interface language (reserved for future use). */
  lang?: string;
  explanationLang: "uz" | "ru" | "en";
  /** Completed attempts at this set before the page was opened. */
  previousAttempts?: number;
  /** Studio preview (authors only): marked in the browser with the set's own keys, everything shown, nothing saved. */
  preview?: { keys: Record<string, ItemKey>; explanations: Record<string, Multi | null>; transcript: string | null };
  t: RunnerText;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [explLang, setExplLang] = useState<"uz" | "ru" | "en">(explanationLang);
  const [startedAt, setStartedAt] = useState(() => new Date().toISOString());
  const [examMode, setExamMode] = useState(true);
  const [pending, startTransition] = useTransition();
  const [attemptsDone, setAttemptsDone] = useState(previousAttempts);
  /** Right/wrong marks from the last check, kept while the student fixes answers (attempts 1–2). */
  const [marks, setMarks] = useState<Record<string, boolean> | null>(null);
  /** Listening: once the recording was played in exam mode, practice mode is locked for this attempt. */
  const [listened, setListened] = useState(false);
  /** Small screens: show the text or the questions. */
  const [tab, setTab] = useState<"text" | "questions">("text");
  const s = group.stimulus;
  const done = result !== null;

  const answeredCount = useMemo(() => Object.values(answers).filter((v) => v.trim()).length, [answers]);
  const set = (id: string, v: string) => !done && setAnswers((a) => ({ ...a, [id]: v }));

  function submit() {
    setError(null);
    if (preview) {
      const { results, score, max } = scoreAll(group.items, answers, preview.keys);
      const feedback: Record<string, ItemFeedback> = {};
      for (const item of group.items) {
        const key = preview.keys[item.id];
        feedback[item.id] = {
          correct: results[item.id].correct,
          reason: results[item.id].reason,
          given: answers[item.id] ?? "",
          correctAnswer: item.task_type === "gap_fill_open" ? (key?.accepted_answers ?? []).join(" / ") : (key?.correct_option ?? ""),
          explanation: preview.explanations[item.id] ?? null,
        };
      }
      setResult({ score, max, feedback, transcript: preview.transcript, attempt: REVEAL_AFTER_ATTEMPTS, revealed: true });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    startTransition(async () => {
      const r = await submitPractice({ groupId: group.id, answers, startedAt });
      if ("error" in r) setError(t.error);
      else {
        setResult(r);
        setAttemptsDone(r.attempt);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  /** Attempts 1–2: keep the answers and the red/green marks so the student can fix the wrong ones. */
  function fixAnswers() {
    if (!result) return;
    setMarks(Object.fromEntries(Object.entries(result.feedback).map(([id, f]) => [id, f.correct])));
    setResult(null);
    setListened(false);
    setStartedAt(new Date().toISOString());
  }

  /** After the answers were shown: a clean new attempt. */
  function reset() {
    setAnswers({});
    setMarks(null);
    setResult(null);
    setListened(false);
    setStartedAt(new Date().toISOString());
  }

  const nextAttempt = attemptsDone + 1;

  const hasText = !!(s.title || s.passage || s.paragraphs || s.texts || group.image_url);
  const onlyLetters = s.options?.every((o) => o.text.trim() === o.key) ?? false;
  const sectionFor = (n: number) => s.sections?.find((sec) => sec.from === n);

  return (
    <div className="space-y-6">
      {done && (
        <div className="rounded-card border border-line bg-white p-5 shadow-sm">
          <p className="text-sm text-muted">{t.score}</p>
          <p className="mt-1 text-3xl font-bold">
            <span className={result.score / result.max >= 0.7 ? "text-mint-600" : result.score / result.max >= 0.4 ? "text-brand-700" : "text-danger-600"}>
              {result.score}
            </span>
            <span className="text-muted"> / {result.max}</span>
          </p>
          {!preview && <p className="mt-1 text-sm text-muted">{fill(t.attempt, { n: result.attempt, max: REVEAL_AFTER_ATTEMPTS })}</p>}
          <p className={`mt-3 rounded-xl px-4 py-2.5 text-sm ${result.revealed ? "bg-mint-50 text-ink" : "bg-brand-50 text-brand-700"}`}>
            {result.revealed ? t.revealedNote : fill(t.hiddenNote, { max: REVEAL_AFTER_ATTEMPTS })}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {result.revealed ? (
              <button onClick={reset} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">
                {t.startOver}
              </button>
            ) : (
              <button onClick={fixAnswers} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700">
                {t.fixAnswers}
              </button>
            )}
            {result.revealed && <label className="flex items-center gap-2 text-sm text-muted">
              {t.explainIn}
              <select value={explLang} onChange={(e) => setExplLang(e.target.value as "uz" | "ru" | "en")} className="rounded-lg border border-line px-2 py-1 text-sm">
                <option value="uz">O‘zbekcha</option>
                <option value="ru">Русский</option>
                <option value="en">English</option>
              </select>
            </label>}
          </div>
        </div>
      )}

      {group.skill === "listening" && (
        <div className="rounded-card border border-line bg-white p-5 shadow-sm">
          {!done && (
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <button
                onClick={() => setExamMode(true)}
                className={`rounded-lg px-3 py-1.5 font-medium ${examMode ? "bg-brand-600 text-white" : "bg-surface text-muted"}`}
              >
                {t.examMode}
              </button>
              <button
                onClick={() => setExamMode(false)}
                disabled={examMode && listened}
                title={examMode && listened ? t.modeLocked : undefined}
                className={`rounded-lg px-3 py-1.5 font-medium disabled:cursor-not-allowed disabled:opacity-50 ${!examMode ? "bg-brand-600 text-white" : "bg-surface text-muted"}`}
              >
                {t.practiceMode}
              </button>
              <span className="text-xs text-muted">{examMode && listened ? t.modeLocked : t.modeHint}</span>
            </div>
          )}
          {group.audio_url ? (
            <AudioPlayer
              key={`${examMode}-${startedAt}`}
              src={group.audio_url}
              maxPlays={examMode && !done ? group.play_count : null}
              labels={{ playsLeft: t.playsLeft, play: t.play }}
              onStart={async () => {
                setListened(true);
                return true;
              }}
            />
          ) : (
            <p className="text-sm text-muted">🔇 Audio coming soon.</p>
          )}
          {done && result.transcript && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm font-semibold text-brand-700">{t.transcript}</summary>
              <div className="mt-3 rounded-xl bg-surface p-4">
                <Passage text={result.transcript} />
              </div>
            </details>
          )}
        </div>
      )}

      {hasText && (
        <div className="sticky top-[var(--hdr)] z-20 -mx-1 flex gap-1 rounded-xl border border-line bg-white/95 p-1 shadow-sm backdrop-blur lg:hidden" role="tablist">
          {(["text", "questions"] as const).map((k) => (
            <button
              key={k}
              role="tab"
              aria-selected={tab === k}
              onClick={() => {
                setTab(k);
                window.scrollTo({ top: 0 });
              }}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-semibold ${tab === k ? "bg-brand-600 text-white" : "text-muted"}`}
            >
              {k === "text" ? t.tabText : `${t.tabQuestions} (${answeredCount}/${group.items.length})`}
            </button>
          ))}
        </div>
      )}

      {/* Desktop: text and questions side by side, each scrolling on its own inside one screen-high frame. */}
      <div className={`grid gap-6 ${hasText ? "lg:h-[calc(100dvh-var(--hdr)-4.5rem)] lg:grid-cols-2" : ""}`}>
        {/* Stimulus */}
        <div className={`space-y-4 lg:overflow-y-auto lg:overscroll-contain lg:pr-1 ${hasText && tab !== "text" ? "hidden lg:block" : ""} ${hasText ? "" : "hidden"}`}>
          {(s.title || s.passage || s.paragraphs || s.texts || group.image_url) && (
            <div className="rounded-card border border-line bg-white p-5 shadow-sm">
              {s.title && <h2 className="mb-3 text-lg font-bold">{s.title}</h2>}
              {group.image_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={group.image_url} alt={s.title ?? "map"} className="mb-4 w-full rounded-xl border border-line" />
              )}
              {s.passage && <Passage text={s.passage} />}
              {s.paragraphs?.map((p) => (
                <div key={p.label} className="mt-3">
                  <p className="text-sm font-bold text-brand-700">{p.label}</p>
                  <Passage text={p.text} />
                </div>
              ))}
              {s.texts && (
                <div className="space-y-3">
                  {s.texts.map((tx) => (
                    <div key={tx.number} className="rounded-xl border border-line p-4">
                      <p className="text-sm font-bold text-brand-700">
                        {tx.number}
                        {tx.title ? ` · ${tx.title}` : ""}
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm leading-6">{tx.body}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Questions — the list of statements / headings / places stays at the top of this column */}
        <div className={`space-y-3 lg:overflow-y-auto lg:overscroll-contain lg:pr-1 ${hasText && tab !== "questions" ? "hidden lg:block" : ""}`}>
          {s.options && !onlyLetters && (
            <div className="rounded-card border border-brand-100 bg-white p-4 shadow-sm">
              {s.optionsTitle && <p className="mb-2 text-sm font-semibold">{s.optionsTitle}</p>}
              <ul className="space-y-1 text-sm leading-6">
                {s.options.map((o) => (
                  <li key={o.key}>
                    <span className="font-bold text-brand-700">{o.key})</span> {o.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {group.items.map((item) => {
            const sec = sectionFor(item.number);
            return (
              <div key={item.id}>
                {sec && (
                  <div className="mb-2 mt-4 rounded-xl bg-violet-50 px-4 py-2.5 text-sm text-ink">
                    {sec.title && <p className="font-semibold">{sec.title}</p>}
                    <p>{sec.instructions}</p>
                  </div>
                )}
                <Question
                  done={done}
                  item={item}
                  sharedOptions={s.options ?? null}
                  value={answers[item.id] ?? ""}
                  onChange={(v) => set(item.id, v)}
                  feedback={result?.feedback[item.id]}
                  mark={marks?.[item.id]}
                  explLang={explLang}
                  t={t}
                />
              </div>
            );
          })}

          {!done && (
            <div className="sticky bottom-4 z-10 rounded-card border border-line bg-white/95 p-4 shadow-lg backdrop-blur lg:bottom-0">
              {error && <p className="mb-2 text-sm text-danger-600">{error}</p>}
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm text-muted">
                  {t.answered}: {answeredCount} / {group.items.length}
                  {!preview && nextAttempt <= REVEAL_AFTER_ATTEMPTS && (
                    <span className="ml-3">{fill(t.attempt, { n: nextAttempt, max: REVEAL_AFTER_ATTEMPTS })}</span>
                  )}
                </span>
                <button
                  onClick={submit}
                  disabled={pending}
                  className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {pending ? t.submitting : t.submit}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

}

export function Question({
  done,
  item,
  sharedOptions,
  value,
  onChange,
  feedback,
  mark,
  explLang: el,
  t: tt,
}: {
  done: boolean;
  item: PracticeItem;
  sharedOptions: { key: string; text: string }[] | null;
  value: string;
  onChange: (v: string) => void;
  feedback?: ItemFeedback;
  /** right/wrong from the previous check while the student fixes answers */
  mark?: boolean;
  explLang: "uz" | "ru" | "en";
  t: RunnerText;
}) {
  const ok = feedback ? feedback.correct : mark;
  const [showWhy, setShowWhy] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const hint = item.hint ? pick(item.hint, el) : "";
  const why = feedback?.explanation ? pick(feedback.explanation, el) : "";
  const border = ok === true ? "border-mint-600 bg-mint-50/40" : ok === false ? "border-danger-600 bg-danger-50/40" : "border-line bg-white";
  const options =
    item.task_type === "tfni" ? TFNI_OPTIONS : item.task_type === "mcq" || item.task_type === "choose_reply" ? (item.options ?? []) : null;
  const name = `q-${item.id}`;
  return (
    <div className={`rounded-card border p-4 shadow-sm ${border}`}>
      <div className="flex gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">{item.number}</span>
        <div className="min-w-0 flex-1 space-y-2.5">
          {item.stem ? (
            <p className="text-[15px] leading-6">{item.stem}</p>
          ) : item.task_type === "choose_reply" ? (
            <p className="text-[15px] leading-6 text-muted">🎧 Listen to sentence {item.number}. Choose the best reply.</p>
          ) : null}

          {options && (
            <div className="space-y-1.5" role="radiogroup" aria-label={`Question ${item.number}`}>
              {options.map((o) => (
                <label key={o.key} className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-surface ${done ? "cursor-default" : ""}`}>
                  <input
                    type="radio"
                    name={name}
                    value={o.key}
                    checked={value === o.key}
                    disabled={done}
                    onChange={() => onChange(o.key)}
                    className="mt-0.5 accent-brand-600"
                  />
                  <span>
                    <span className="font-semibold">{o.key})</span> {o.text}
                  </span>
                </label>
              ))}
            </div>
          )}

          {(item.task_type === "matching_with_extras" || item.task_type === "map_labelling") && sharedOptions && (
            <select
              value={value}
              disabled={done}
              onChange={(e) => onChange(e.target.value)}
              aria-label={`Question ${item.number}`}
              className="w-full max-w-full rounded-xl border border-line bg-white px-3 py-2 text-sm sm:w-auto"
            >
              <option value="">—</option>
              {sharedOptions.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.text.trim() && o.text.trim() !== o.key ? `${o.key}) ${o.text.length > 70 ? `${o.text.slice(0, 68)}…` : o.text}` : o.key}
                </option>
              ))}
            </select>
          )}

          {item.task_type === "gap_fill_open" && (
            <input
              value={value}
              disabled={done}
              onChange={(e) => onChange(e.target.value)}
              maxLength={60}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              aria-label={`Question ${item.number}`}
              className="w-full max-w-xs rounded-xl border border-line bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          )}

          {/* Attempts 1–2: a wrong question gets its hint (where to look or listen), never the answer. */}
          {((feedback && feedback.correctAnswer === null && !feedback.correct) || (!feedback && mark === false)) && (
            <div className="space-y-1.5 border-t border-line pt-2">
              {hint && (
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  aria-expanded={showHint}
                  className="rounded-lg bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-500 hover:bg-violet-100"
                >
                  💡 {showHint ? tt.hideHint : tt.showHint}
                </button>
              )}
              {hint && showHint && <p className="rounded-lg bg-white/80 px-3 py-2 text-sm text-ink">{hint}</p>}
              <p className="text-xs text-muted">{tt.explanationLater}</p>
            </div>
          )}
          {feedback && feedback.correctAnswer === null && feedback.reason === "word_limit" && (
            <p className="text-xs text-danger-600">{tt.wordLimit}</p>
          )}

          {feedback && feedback.correctAnswer !== null && (
            <div className="space-y-1 border-t border-line pt-2 text-sm">
              {!feedback.correct && (
                <p>
                  <span className="text-muted">{tt.yourAnswer}:</span>{" "}
                  <span className="font-medium">{feedback.given || tt.noAnswer}</span>
                  {feedback.reason === "word_limit" && <span className="ml-1 text-xs text-danger-600">({tt.wordLimit})</span>}
                </p>
              )}
              <p>
                <span className="text-muted">{tt.correctAnswer}:</span>{" "}
                <span className="font-semibold text-mint-600">{feedback.correctAnswer}</span>
              </p>
              {why && (
                <div>
                  <button
                    type="button"
                    onClick={() => setShowWhy((v) => !v)}
                    aria-expanded={showWhy}
                    className={`mt-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${feedback.correct ? "text-brand-700 hover:bg-brand-50" : "bg-danger-50 text-danger-600 hover:opacity-90"}`}
                  >
                    💡 {showWhy ? tt.hideExplanation : tt.showExplanation}
                  </button>
                  {showWhy && <p className="mt-1.5 rounded-lg bg-white/70 px-3 py-2 text-muted">{why}</p>}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
