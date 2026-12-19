"use client";

import type { Word } from "@/modules/vocab/queries";

/** Pronunciation with the device's own English voice (free, works offline on most phones). */
export function speak(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "en-GB";
  u.rate = 0.9;
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en-GB")) ?? window.speechSynthesis.getVoices().find((v) => v.lang.startsWith("en"));
  if (voice) u.voice = voice;
  window.speechSynthesis.speak(u);
}

export function SpeakButton({ text, label }: { text: string; label: string }) {
  return (
    <button type="button" onClick={() => speak(text)} aria-label={`${label}: ${text}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line bg-white text-sm hover:bg-brand-50">
      🔊
    </button>
  );
}

export const tr = (w: Pick<Word, "translation">, l: "uz" | "ru") => w.translation?.[l] ?? w.translation?.uz ?? w.translation?.ru ?? "";

export function WordCard({ w, tl, t }: { w: Word; tl: "uz" | "ru"; t: Record<string, string> }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-2">
        <span className="text-xl font-bold">{w.word}</span>
        <SpeakButton text={w.word} label={t.listen} />
        {w.part_of_speech && <span className="text-xs italic text-muted">{w.part_of_speech}</span>}
        {w.ipa && <span className="text-sm text-muted">{w.ipa}</span>}
      </div>
      <p className="font-medium text-brand-700">{tr(w, tl)}</p>
      {w.definition && <p className="text-sm">{w.definition}</p>}
      {w.example && <p className="text-sm italic text-muted">“{w.example}”</p>}
      {w.collocations?.length > 0 && <p className="text-xs text-muted">{t.collocations}: {w.collocations.join(" · ")}</p>}
    </div>
  );
}
