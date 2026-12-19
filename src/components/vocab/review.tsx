"use client";

import { useState } from "react";
import { gradeWord, recordVocabSession } from "@/modules/vocab/actions";
import type { Word } from "@/modules/vocab/queries";
import type { Grade } from "@/modules/vocab/srs";
import { speak, WordCard } from "./shared";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/** Daily review: see the word, recall the meaning, flip, rate yourself. "Again" brings the card back today. */
export function ReviewSession({ cards, tl, t }: { cards: Word[]; tl: "uz" | "ru"; t: Record<string, string> }) {
  const [queue, setQueue] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState(0);
  const [knew, setKnew] = useState(0);
  const [saving, setSaving] = useState(false);
  const w = queue[0];

  const rate = async (g: Grade) => {
    if (!w || saving) return;
    setSaving(true);
    await gradeWord(w.id, g);
    setSaving(false);
    setFlipped(false);
    const ok = g !== "again";
    const rest = queue.slice(1);
    // "Again": the card goes to the back of today's queue
    setQueue(ok ? rest : [...rest, w]);
    setDone((d) => d + 1);
    if (ok) setKnew((k) => k + 1);
    if (ok && rest.length === 0) void recordVocabSession("review", null, knew + 1, done + 1);
  };

  if (!w) {
    return (
      <div className="rounded-card border border-mint-100 bg-mint-50 p-6 text-center">
        <p className="text-lg font-semibold text-mint-600">{done ? fill(t.reviewDone, { n: done }) : t.nothingDue}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4 rounded-card border border-line bg-white p-5 shadow-sm">
      <p className="text-sm text-muted">{fill(t.reviewLeft, { n: queue.length })}</p>
      {!flipped ? (
        <button onClick={() => { setFlipped(true); speak(w.word); }} className="block w-full rounded-card border border-dashed border-brand-500 bg-brand-50 p-10 text-center">
          <span className="text-3xl font-bold">{w.word}</span>
          <span className="mt-2 block text-sm text-muted">{t.recallThenFlip}</span>
        </button>
      ) : (
        <>
          <WordCard w={w} tl={tl} t={t} />
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {(
              [
                ["again", t.gAgain, "bg-danger-50 text-danger-600"],
                ["hard", t.gHard, "bg-surface"],
                ["good", t.gGood, "bg-brand-50 text-brand-700"],
                ["easy", t.gEasy, "bg-mint-50 text-mint-600"],
              ] as const
            ).map(([g, label, cls]) => (
              <button key={g} disabled={saving} onClick={() => rate(g)} className={`rounded-xl px-3 py-2 text-sm font-semibold ${cls} disabled:opacity-50`}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
