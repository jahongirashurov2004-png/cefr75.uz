"use client";

import { useState, useTransition } from "react";
import { runContentImport } from "@/modules/content-import/actions";
import type { ImportReport } from "@/modules/content-import/import";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function ImportContentButton({ lang, t }: { lang: string; t: Record<string, string> }) {
  const [res, setRes] = useState<ImportReport | { error: string } | null>(null);
  const [busy, start] = useTransition();
  return (
    <div className="rounded-card border border-line bg-white p-4 shadow-sm">
      <p className="font-semibold">{t.importTitle}</p>
      <p className="mt-1 text-sm text-muted">{t.importHelp}</p>
      <button
        disabled={busy}
        onClick={() => start(async () => setRes(await runContentImport(lang)))}
        className="mt-3 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {busy ? t.importing : t.importButton}
      </button>
      {res && "error" in res && <p className="mt-2 text-sm text-danger-600">{t.importError}</p>}
      {res && !("error" in res) && (
        <div className="mt-2 text-sm">
          <p className="text-mint-600">✓ {fill(t.importDone, { topics: res.topics, exercises: res.exercises, words: res.words, writingSets: res.writingSets, speakingSets: res.speakingSets })}</p>
          <p className="text-mint-600">✓ {fill(t.importDone2, { readingSets: res.readingSets, questions: res.questions, mocks: res.mocks })}</p>
          {res.skipped.map((s) => (
            <p key={s} className="text-danger-600">⚠ {s}</p>
          ))}
        </div>
      )}
    </div>
  );
}
