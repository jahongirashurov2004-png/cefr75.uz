"use client";

import { useState, useTransition } from "react";
import { setNotebook, startLearning } from "@/modules/vocab/actions";
import type { MyCard, Word } from "@/modules/vocab/queries";
import { SpeakButton, tr } from "./shared";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
type Row = Word & { card: MyCard | null };

export function WordList({ lang, topic, words, tl: initialTl, t }: { lang: string; topic: string; words: Row[]; tl: "uz" | "ru"; t: Record<string, string> }) {
  const [tl, setTl] = useState(initialTl);
  const [stars, setStars] = useState<Record<string, boolean>>(Object.fromEntries(words.map((w) => [w.id, !!w.card?.in_notebook])));
  const [learning, setLearning] = useState(words.some((w) => w.card));
  const [msg, setMsg] = useState("");
  const [busy, start] = useTransition();
  const status = (w: Row) => (!w.card && !learning ? null : w.card && w.card.interval_days >= 3 ? "learned" : "learning");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button
          disabled={busy}
          onClick={() =>
            start(async () => {
              const r = await startLearning(lang, topic);
              if (r.ok) {
                setLearning(true);
                setMsg(fill(t.added, { n: r.added }));
              }
            })
          }
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {learning ? t.addAgain : t.learnThese}
        </button>
        {msg && <span className="text-sm text-mint-600">{msg}</span>}
        <span className="ml-auto flex gap-1 text-sm">
          {(["uz", "ru"] as const).map((x) => (
            <button key={x} onClick={() => setTl(x)} className={`rounded-lg border px-2 py-0.5 ${tl === x ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white"}`}>
              {x.toUpperCase()}
            </button>
          ))}
        </span>
      </div>
      <ul className="divide-y divide-line rounded-card border border-line bg-white shadow-sm">
        {words.map((w) => {
          const st = status(w);
          return (
            <li key={w.id} className="flex gap-3 p-3">
              <SpeakButton text={w.word} label={t.listen} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold">{w.word}</span>
                  {w.part_of_speech && <span className="text-xs italic text-muted">{w.part_of_speech}</span>}
                  {w.ipa && <span className="text-xs text-muted">{w.ipa}</span>}
                  {w.level && <span className="text-xs text-violet-500">{w.level}</span>}
                  {st && <span className={`text-xs ${st === "learned" ? "text-mint-600" : "text-muted"}`}>{st === "learned" ? `✓ ${t.learned}` : t.learning}</span>}
                </p>
                <p className="text-sm font-medium text-brand-700">{tr(w, tl)}</p>
                {w.definition && <p className="text-sm text-muted">{w.definition}</p>}
                {w.example && <p className="text-sm italic text-muted">“{w.example}”</p>}
              </div>
              <button
                aria-label={stars[w.id] ? t.unstar : t.star}
                title={stars[w.id] ? t.unstar : t.star}
                onClick={() => {
                  const on = !stars[w.id];
                  setStars((s) => ({ ...s, [w.id]: on }));
                  void setNotebook(w.id, on);
                }}
                className={`h-8 w-8 shrink-0 text-xl ${stars[w.id] ? "text-violet-500" : "text-line hover:text-muted"}`}
              >
                ★
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
