"use client";

import { useState } from "react";
import { saveNote, setNotebook } from "@/modules/vocab/actions";
import type { Word } from "@/modules/vocab/queries";
import { SpeakButton, tr } from "./shared";

export function Notebook({ words, tl, t }: { words: (Word & { note: string | null; learned: boolean })[]; tl: "uz" | "ru"; t: Record<string, string> }) {
  const [list, setList] = useState(words);
  const [saved, setSaved] = useState<string | null>(null);
  if (!list.length) return <p className="text-sm text-muted">{t.notebookEmpty}</p>;
  return (
    <ul className="space-y-3">
      {list.map((w) => (
        <li key={w.id} className="rounded-card border border-line bg-white p-4 shadow-sm">
          <div className="flex items-start gap-3">
            <SpeakButton text={w.word} label={t.listen} />
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">{w.word}</span>
                {w.ipa && <span className="text-xs text-muted">{w.ipa}</span>}
                {w.learned && <span className="text-xs text-mint-600">✓ {t.learned}</span>}
              </p>
              <p className="text-sm font-medium text-brand-700">{tr(w, tl)}</p>
              {w.example && <p className="text-sm italic text-muted">“{w.example}”</p>}
              <label className="mt-2 block text-xs text-muted">
                {t.myNote}
                <textarea
                  defaultValue={w.note ?? ""}
                  rows={2}
                  maxLength={500}
                  placeholder={t.myNoteHint}
                  onBlur={async (e) => {
                    if ((e.target.value || null) === (w.note || null)) return;
                    const r = await saveNote(w.id, e.target.value);
                    if (r.ok) setSaved(w.id);
                  }}
                  className="mt-1 block w-full rounded-lg border border-line px-2 py-1 text-sm text-ink"
                />
              </label>
              {saved === w.id && <p className="text-xs text-mint-600">✓ {t.noteSaved}</p>}
            </div>
            <button
              onClick={() => {
                void setNotebook(w.id, false);
                setList((l) => l.filter((x) => x.id !== w.id));
              }}
              title={t.unstar}
              aria-label={t.unstar}
              className="text-xl text-violet-500"
            >
              ★
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
