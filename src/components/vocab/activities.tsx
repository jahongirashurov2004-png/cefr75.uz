"use client";

import { useMemo, useState } from "react";
import { recordVocabSession } from "@/modules/vocab/actions";
import type { Word } from "@/modules/vocab/queries";
import { gapSentence, mulberry32, pickOptions } from "@/modules/vocab/srs";
import { speak, tr, WordCard } from "./shared";

type Mode = "flashcards" | "meaning" | "spelling" | "gap";
const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const ROUND = 10;
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7);

function shuffled<T>(xs: readonly T[], seed: number): T[] {
  const r = mulberry32(seed);
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function VocabActivities({ topic, words, tl, t }: { topic: string; words: Word[]; tl: "uz" | "ru"; t: Record<string, string> }) {
  const [mode, setMode] = useState<Mode | null>(null);
  const [round, setRound] = useState(0);
  const [i, setI] = useState(0);
  const [right, setRight] = useState(0);
  const [answer, setAnswer] = useState("");
  const [shown, setShown] = useState<null | boolean>(null); // null = not answered, true/false = right/wrong
  const seed = hash(topic) + round * 7919;

  const deck = useMemo(() => {
    if (!mode) return [];
    const pool = mode === "gap" ? words.filter((w) => w.example && gapSentence(w.example, w.word)) : words;
    return shuffled(pool, seed).slice(0, ROUND);
  }, [mode, words, seed]);
  const w = deck[i];
  const finished = mode !== null && i >= deck.length;

  const begin = (m: Mode) => {
    setMode(m);
    setRound((r) => r + 1);
    setI(0);
    setRight(0);
    setAnswer("");
    setShown(null);
  };
  const next = (ok: boolean) => {
    const total = right + (ok ? 1 : 0);
    setRight(total);
    setAnswer("");
    setShown(null);
    if (i + 1 >= deck.length && mode) void recordVocabSession(mode, topic, total, deck.length);
    setI(i + 1);
  };
  const judge = (ok: boolean) => setShown(ok);

  const modes: { m: Mode; label: string; help: string }[] = [
    { m: "flashcards", label: t.flashcards, help: t.flashcardsHelp },
    { m: "meaning", label: t.meaning, help: t.meaningHelp },
    { m: "spelling", label: t.spelling, help: t.spellingHelp },
    { m: "gap", label: t.gapFill, help: t.gapFillHelp },
  ];

  if (!mode) {
    return (
      <div className="grid gap-3 sm:grid-cols-2">
        {modes.map((x) => (
          <button key={x.m} onClick={() => begin(x.m)} disabled={words.length < 4} className="rounded-card border border-line bg-white p-4 text-left shadow-sm hover:border-brand-500 disabled:opacity-50">
            <p className="font-semibold">{x.label}</p>
            <p className="mt-1 text-sm text-muted">{x.help}</p>
          </button>
        ))}
      </div>
    );
  }

  if (finished) {
    return (
      <div className="space-y-3 rounded-card border border-line bg-white p-6 text-center shadow-sm">
        <p className="text-2xl font-bold">{fill(t.roundScore, { a: right, n: deck.length })}</p>
        <div className="flex justify-center gap-2">
          <button onClick={() => begin(mode)} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">{t.again}</button>
          <button onClick={() => setMode(null)} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">{t.otherActivity}</button>
        </div>
      </div>
    );
  }

  const options =
    mode === "meaning"
      ? pickOptions(tr(w, tl), words.map((x) => tr(x, tl)), 4, seed + i)
      : mode === "gap"
        ? pickOptions(w.word, words.map((x) => x.word), 4, seed + i)
        : [];
  const correctText = mode === "meaning" ? tr(w, tl) : w.word;

  return (
    <div className="space-y-4 rounded-card border border-line bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between text-sm text-muted">
        <span className="font-semibold text-ink">{modes.find((x) => x.m === mode)?.label}</span>
        <span>
          {i + 1} / {deck.length} · ✓ {right}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full bg-brand-500" style={{ width: `${(100 * i) / deck.length}%` }} />
      </div>

      {mode === "flashcards" &&
        (shown === null ? (
          <button onClick={() => setShown(true)} className="block w-full rounded-card border border-dashed border-brand-500 bg-brand-50 p-8 text-center">
            <span className="text-2xl font-bold">{w.word}</span>
            <span className="mt-2 block text-sm text-muted">{t.tapToFlip}</span>
          </button>
        ) : (
          <div className="space-y-4">
            <WordCard w={w} tl={tl} t={t} />
            <div className="flex gap-2">
              <button onClick={() => next(false)} className="flex-1 rounded-xl border border-line px-4 py-2 text-sm font-semibold">{t.notYet}</button>
              <button onClick={() => next(true)} className="flex-1 rounded-xl bg-mint-600 px-4 py-2 text-sm font-semibold text-white">{t.knewIt}</button>
            </div>
          </div>
        ))}

      {(mode === "meaning" || mode === "gap") && (
        <div className="space-y-3">
          {mode === "meaning" ? (
            <p className="text-center text-2xl font-bold">
              {w.word}{" "}
              <button onClick={() => speak(w.word)} aria-label={t.listen} className="text-base">🔊</button>
            </p>
          ) : (
            <p className="text-[17px] leading-8">{gapSentence(w.example ?? "", w.word)}</p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            {options.map((o) => (
              <button
                key={o}
                disabled={shown !== null}
                onClick={() => {
                  setAnswer(o);
                  judge(o === correctText);
                }}
                className={`rounded-xl border px-3 py-2 text-left text-sm ${shown !== null && o === correctText ? "border-mint-600 bg-mint-50" : shown === false && o === answer ? "border-danger-600 bg-danger-50" : "border-line hover:bg-brand-50"}`}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      )}

      {mode === "spelling" && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (shown === null && answer.trim()) judge(answer.trim().toLowerCase() === w.word.toLowerCase());
          }}
          className="space-y-3"
        >
          <p className="text-lg font-semibold text-brand-700">{tr(w, tl)}</p>
          {w.definition && <p className="text-sm text-muted">{w.definition}</p>}
          <button type="button" onClick={() => speak(w.word)} className="rounded-lg border border-line px-3 py-1 text-sm">🔊 {t.listen}</button>
          <input
            value={answer}
            onChange={(e) => setAnswer(e.target.value)}
            disabled={shown !== null}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label={t.typeWord}
            placeholder={t.typeWord}
            className="block w-full rounded-xl border border-line px-3 py-2 text-lg focus:border-brand-500 focus:outline-none"
          />
          {shown === null && <button className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">{t.check}</button>}
        </form>
      )}

      {shown !== null && mode !== "flashcards" && (
        <div className={`rounded-xl px-3 py-2 text-sm ${shown ? "bg-mint-50 text-mint-600" : "bg-danger-50 text-danger-600"}`}>
          <p className="font-semibold">{shown ? `✓ ${t.correct}` : `✗ ${fill(t.itWas, { w: w.word })}`}</p>
          {!shown && <p className="text-ink">{tr(w, tl)}{w.example ? ` — “${w.example}”` : ""}</p>}
          <button onClick={() => next(shown)} className="mt-2 rounded-lg bg-white px-3 py-1 font-semibold text-ink shadow-sm">{t.next} →</button>
        </div>
      )}
    </div>
  );
}
