"use client";

import { useState, useTransition } from "react";
import { checkGrammar, submitGrammarTest } from "@/modules/grammar/actions";
import { bareToken, tokens, type GrammarResult } from "@/modules/grammar/marking";
import type { GrammarExercise, GrammarTopicView, Multi3 } from "@/modules/grammar/queries";

type L = "uz" | "ru" | "en";
const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const pick = (m: Multi3 | undefined, l: L) => m?.[l] || m?.en || m?.uz || "";

/** The answer control for one exercise. */
export function ExerciseInput({ ex, value, onChange, disabled, t }: { ex: GrammarExercise; value: string; onChange: (v: string) => void; disabled: boolean; t: Record<string, string> }) {
  if (ex.kind === "choose") {
    const [before, after] = ex.prompt.split("___");
    return (
      <div className="space-y-2">
        <p className="text-[15px] leading-7">
          {before}
          <span className="mx-1 inline-block min-w-16 border-b-2 border-brand-500 text-center font-semibold text-brand-700">{value || "\u00a0"}</span>
          {after}
        </p>
        <div className="flex flex-wrap gap-2">
          {ex.options.map((o) => (
            <button key={o} type="button" disabled={disabled} onClick={() => onChange(o)} className={`rounded-xl border px-3 py-1.5 text-sm ${value === o ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}>
              {o}
            </button>
          ))}
        </div>
      </div>
    );
  }
  if (ex.kind === "gap") {
    const [before, after] = ex.prompt.split("___");
    return (
      <p className="text-[15px] leading-8">
        {before}
        <input
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          aria-label={t.yourAnswer}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="mx-1 w-40 rounded-lg border border-line px-2 py-0.5 text-center font-semibold text-brand-700 focus:border-brand-500 focus:outline-none"
        />
        {ex.hint && <span className="text-sm text-muted">({ex.hint})</span>}
        {after}
      </p>
    );
  }
  if (ex.kind === "error") {
    return (
      <div className="space-y-2">
        <p className="text-xs text-muted">{t.tapMistake}</p>
        <p className="flex flex-wrap gap-1.5 text-[15px]">
          {tokens(ex.prompt).map((w, i) => {
            const bare = bareToken(w);
            return (
              <button key={i} type="button" disabled={disabled} onClick={() => onChange(bare)} className={`rounded-lg border px-2 py-0.5 ${value === bare ? "border-danger-600 bg-danger-50 text-danger-600" : "border-transparent hover:border-line hover:bg-surface"}`}>
                {w}
              </button>
            );
          })}
        </p>
      </div>
    );
  }
  // order: build the sentence from word tiles
  const chosen = value ? value.split(" ") : [];
  const left = [...ex.options];
  for (const w of chosen) {
    const i = left.indexOf(w);
    if (i >= 0) left.splice(i, 1);
  }
  return (
    <div className="space-y-2">
      <p className="text-xs text-muted">{t.tapOrder}</p>
      <div className="flex min-h-11 flex-wrap gap-1.5 rounded-xl border border-dashed border-brand-500 bg-brand-50 p-2">
        {chosen.map((w, i) => (
          <button key={i} type="button" disabled={disabled} onClick={() => onChange(chosen.filter((_, j) => j !== i).join(" "))} className="rounded-lg bg-white px-2 py-1 text-sm font-medium shadow-sm">
            {w}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {left.map((w, i) => (
          <button key={i} type="button" disabled={disabled} onClick={() => onChange([...chosen, w].join(" "))} className="rounded-lg border border-line bg-white px-2 py-1 text-sm hover:bg-surface">
            {w}
          </button>
        ))}
      </div>
    </div>
  );
}

function Feedback({ r, l, t }: { r: GrammarResult; l: L; t: Record<string, string> }) {
  return (
    <div className={`mt-3 rounded-xl px-3 py-2 text-sm ${r.correct ? "bg-mint-50 text-mint-600" : "bg-danger-50 text-danger-600"}`}>
      <p className="font-semibold">
        {r.correct ? `✓ ${t.correct}` : `✗ ${t.notQuite}`} {!r.correct && <span className="font-normal text-ink">{t.rightAnswer}: <b>{r.answers[0]}</b></span>}
      </p>
      {r.explanation && <p className="mt-1 text-ink">{pick(r.explanation, l)}</p>}
    </div>
  );
}

export function GrammarLesson({ topic, initialLang, t, isStudent }: { topic: GrammarTopicView; initialLang: L; t: Record<string, string>; isStudent: boolean }) {
  const [l, setL] = useState<L>(initialLang);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, GrammarResult>>({});
  const [test, setTest] = useState<{ percent: number; results: GrammarResult[] } | null>(null);
  const [busy, start] = useTransition();
  const set = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  const practiceDone = Object.values(checked).length;
  const practiceRight = Object.values(checked).filter((r) => r.correct).length;
  const testRes = new Map((test?.results ?? []).map((r) => [r.id, r]));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-muted">{t.explainIn}</span>
        {(["uz", "ru", "en"] as const).map((x) => (
          <button key={x} onClick={() => setL(x)} className={`rounded-lg border px-2.5 py-1 ${l === x ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}>
            {x === "uz" ? "O‘zbekcha" : x === "ru" ? "Русский" : "English"}
          </button>
        ))}
      </div>

      <section className="rounded-card border border-line bg-white p-5 shadow-sm">
        <h2 className="font-semibold">{t.explanation}</h2>
        <div className="mt-2 space-y-2 text-[15px] leading-7">
          {pick(topic.explanation, l)
            .split(/\n\n+/)
            .map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </section>

      {topic.rules.length > 0 && (
        <section className="grid gap-3 md:grid-cols-2">
          {topic.rules.map((r, i) => (
            <div key={i} className="rounded-card border border-brand-100 bg-brand-50 p-4">
              <p className="font-semibold text-brand-700">{pick(r.title, l)}</p>
              {r.form && <p className="mt-1 rounded-lg bg-white px-2 py-1 font-mono text-sm">{r.form}</p>}
              <p className="mt-2 text-sm leading-6">{pick(r.use, l)}</p>
            </div>
          ))}
        </section>
      )}

      {topic.examples.length > 0 && (
        <section className="rounded-card border border-line bg-white p-5 shadow-sm">
          <h2 className="font-semibold">{t.examples}</h2>
          <ul className="mt-2 space-y-2">
            {topic.examples.map((e, i) => (
              <li key={i} className="text-[15px]">
                <span className="font-medium">{e.en}</span>
                {l !== "en" && e[l] && <span className="block text-sm text-muted">{e[l]}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {topic.mistakes.length > 0 && (
        <section className="rounded-card border border-line bg-white p-5 shadow-sm">
          <h2 className="font-semibold">{t.mistakes}</h2>
          <ul className="mt-2 space-y-3">
            {topic.mistakes.map((m, i) => (
              <li key={i} className="text-sm">
                <p className="text-danger-600 line-through decoration-1">✗ {m.wrong}</p>
                <p className="font-medium text-mint-600">✓ {m.right}</p>
                <p className="text-muted">{pick(m.note, l)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {topic.practice.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-bold">{t.practice}</h2>
            <span className="text-sm text-muted">{fill(t.practiceScore, { a: practiceRight, n: practiceDone, total: topic.practice.length })}</span>
          </div>
          {topic.practice.map((ex, i) => {
            const r = checked[ex.id];
            return (
              <div key={ex.id} className="rounded-card border border-line bg-white p-4 shadow-sm">
                <div className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <ExerciseInput ex={ex} value={answers[ex.id] ?? ""} onChange={(v) => set(ex.id, v)} disabled={!!r} t={t} />
                    {r ? (
                      <Feedback r={r} l={l} t={t} />
                    ) : (
                      <button
                        disabled={busy || !(answers[ex.id] ?? "").trim()}
                        onClick={() =>
                          start(async () => {
                            const res = await checkGrammar(ex.id, answers[ex.id] ?? "");
                            if (res) setChecked((c) => ({ ...c, [ex.id]: res }));
                          })
                        }
                        className="mt-3 rounded-xl bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-40"
                      >
                        {t.check}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {topic.test.length > 0 && (
        <section className="space-y-3 rounded-card border-2 border-violet-100 bg-violet-50 p-4">
          <div>
            <h2 className="text-lg font-bold">{t.miniTest}</h2>
            <p className="text-sm text-muted">{isStudent ? t.miniTestHelp : t.miniTestHelpGuest}</p>
          </div>
          {topic.test.map((ex, i) => {
            const r = testRes.get(ex.id);
            return (
              <div key={ex.id} className="rounded-card border border-line bg-white p-4">
                <div className="flex gap-3">
                  <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-sm font-bold ${r ? (r.correct ? "bg-mint-50 text-mint-600" : "bg-danger-50 text-danger-600") : "bg-violet-50 text-violet-500"}`}>{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <ExerciseInput ex={ex} value={answers[ex.id] ?? ""} onChange={(v) => set(ex.id, v)} disabled={!!test} t={t} />
                    {r && <Feedback r={r} l={l} t={t} />}
                  </div>
                </div>
              </div>
            );
          })}
          {test ? (
            <div className="flex flex-wrap items-center gap-3">
              <p className={`text-lg font-bold ${test.percent >= 80 ? "text-mint-600" : "text-danger-600"}`}>
                {fill(t.testScore, { p: test.percent })} {test.percent >= 80 ? `· ${t.passed}` : `· ${t.tryAgainHint}`}
              </p>
              <button
                onClick={() => {
                  setTest(null);
                  setAnswers((a) => Object.fromEntries(Object.entries(a).filter(([k]) => !topic.test.some((x) => x.id === k))));
                }}
                className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-surface"
              >
                {t.tryAgain}
              </button>
            </div>
          ) : (
            <button
              disabled={busy}
              onClick={() =>
                start(async () => {
                  const res = await submitGrammarTest(topic.id, Object.fromEntries(topic.test.map((x) => [x.id, answers[x.id] ?? ""])));
                  if (res) setTest(res);
                })
              }
              className="rounded-xl bg-violet-500 px-5 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40"
            >
              {fill(t.submitTest, { a: topic.test.filter((x) => (answers[x.id] ?? "").trim()).length, n: topic.test.length })}
            </button>
          )}
        </section>
      )}
    </div>
  );
}
