"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { finishMockSection, registerPlay, saveMockAnswers } from "@/modules/exam/actions";
import type { PracticeGroup } from "@/modules/practice/types";
import { AudioPlayer } from "@/components/practice/audio-player";
import { Passage, Question, type RunnerText } from "@/components/practice/practice-runner";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
type Save = "idle" | "saving" | "saved" | "failed";

export function MockRunner({
  lang,
  attemptId,
  skill,
  sectionLabel,
  timed,
  deadline,
  serverNow,
  groups,
  initialAnswers,
  plays,
  isLast,
  t,
  pt,
}: {
  lang: string;
  attemptId: string;
  skill: "listening" | "reading";
  sectionLabel: string;
  timed: boolean;
  deadline: string | null;
  serverNow: number;
  groups: PracticeGroup[];
  initialAnswers: Record<string, string>;
  plays: Record<string, number>;
  isLast: boolean;
  t: Record<string, string>;
  pt: RunnerText;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>(initialAnswers);
  const [idx, setIdx] = useState(0);
  const [save, setSave] = useState<Save>("idle");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [finishing, startFinish] = useTransition();
  const dirty = useRef(false);
  const finished = useRef(false);
  const latest = useRef(answers);

  // Clock: the server's time decides. The offset corrects a wrong clock on the student's device.
  const offset = useRef<number | null>(null);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    startFinish(async () => {
      await finishMockSection(lang, attemptId, latest.current);
    });
  }, [lang, attemptId]);

  useEffect(() => {
    if (!timed || !deadline) return;
    const end = new Date(deadline).getTime();
    offset.current ??= serverNow - Date.now();
    const tick = () => {
      const left = Math.max(0, end - (Date.now() + (offset.current ?? 0)));
      setRemaining(left);
      if (left <= 0) finish();
    };
    tick();
    const h = setInterval(tick, 1000);
    return () => clearInterval(h);
  }, [timed, deadline, serverNow, finish]);

  // Autosave 1.5 s after the last change.
  useEffect(() => {
    latest.current = answers;
    if (!dirty.current) return;
    const h = setTimeout(async () => {
      setSave("saving");
      const r = await saveMockAnswers(attemptId, latest.current).catch(() => ({ ok: false, reason: "invalid" as const }));
      if (r.ok) {
        dirty.current = false;
        setSave("saved");
      } else if (r.reason === "time") finish();
      else setSave("failed");
    }, 1500);
    return () => clearTimeout(h);
  }, [answers, attemptId, finish]);

  const set = (id: string, v: string) => {
    dirty.current = true;
    setAnswers((a) => ({ ...a, [id]: v }));
  };

  const g = groups[idx];
  const s = g?.stimulus ?? {};
  const onlyLetters = s.options?.every((o) => o.text.trim() === o.key) ?? false;
  const sectionFor = (n: number) => s.sections?.find((x) => x.from === n);
  const countAnswered = (gr: PracticeGroup) => gr.items.filter((i) => (answers[i.id] ?? "").trim()).length;
  const mm = remaining === null ? null : `${Math.floor(remaining / 60000)}:${String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}`;
  const low = remaining !== null && remaining < 5 * 60_000;

  if (finishing || (remaining !== null && remaining <= 0)) {
    return <p className="rounded-card border border-line bg-white p-6 text-center text-sm">{t.timeUp}</p>;
  }

  return (
    <div className="space-y-5">
      {/* Exam bar: section, timer, save state, finish */}
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="font-semibold">{sectionLabel}</span>
        <span className={`rounded-lg px-3 py-1 font-mono text-lg font-bold tabular-nums ${low ? "bg-danger-50 text-danger-600" : "bg-brand-50 text-brand-700"}`} aria-live="off">
          {timed ? (mm ?? "…") : t.untimed}
        </span>
        {timed && <span className="sr-only">{t.timeLeft}</span>}
        <span className={`text-xs ${save === "failed" ? "text-danger-600" : "text-muted"}`}>
          {save === "saving" ? t.saving : save === "saved" ? `✓ ${t.saved}` : save === "failed" ? t.saveFailed : ""}
        </span>
        <button
          onClick={() => {
            if (confirm(t.finishConfirm)) finish();
          }}
          className="ml-auto rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          {isLast ? t.finishLast : fill(t.finish, { section: sectionLabel })}
        </button>
      </div>

      {/* Part tabs */}
      <nav className="flex flex-wrap gap-2" aria-label={sectionLabel}>
        {groups.map((gr, i) => {
          const a = countAnswered(gr);
          return (
            <button
              key={gr.id}
              onClick={() => {
                setIdx(i);
                window.scrollTo({ top: 0 });
              }}
              className={`rounded-xl border px-3 py-2 text-sm ${i === idx ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}
            >
              <span className="font-semibold">{fill(t.part, { n: i + 1 })}</span>{" "}
              <span className={i === idx ? "text-white/80" : "text-muted"}>
                {a}/{gr.items.length}
              </span>
            </button>
          );
        })}
      </nav>

      {g && (
        <div className="space-y-4">
          {(g.instructions as { en?: string } | null)?.en && (
            <p className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-medium text-brand-700">{(g.instructions as { en: string }).en}</p>
          )}

          {skill === "listening" && (
            <div className="rounded-card border border-line bg-white p-5 shadow-sm">
              {timed && <p className="mb-3 text-xs text-muted">{t.audioRule}</p>}
              {g.audio_url ? (
                <AudioPlayer
                  key={g.id}
                  src={g.audio_url}
                  maxPlays={timed ? g.play_count : null}
                  initialPlays={plays[g.id] ?? 0}
                  onStart={async () => (await registerPlay(attemptId, g.id)).ok}
                  labels={{ playsLeft: t.playsLeft, play: t.play }}
                />
              ) : (
                <p className="text-sm text-muted">🔇</p>
              )}
            </div>
          )}

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 lg:sticky lg:top-[calc(var(--hdr)+5rem)] lg:max-h-[calc(100dvh-var(--hdr)-6rem)] lg:overflow-y-auto">
              {(s.title || s.passage || s.paragraphs || s.texts || g.image_url) && (
                <div className="rounded-card border border-line bg-white p-5 shadow-sm">
                  {s.title && <h2 className="mb-3 text-lg font-bold">{s.title}</h2>}
                  {g.image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={g.image_url} alt={s.title ?? "map"} className="mb-4 w-full rounded-xl border border-line" />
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

            <div className="space-y-3">
              {s.options && !onlyLetters && (
                <div className="z-10 rounded-card border border-brand-100 bg-white p-4 shadow-sm lg:sticky lg:top-[calc(var(--hdr)+5rem)] lg:max-h-[45vh] lg:overflow-y-auto">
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
              {g.items.map((item) => {
                const sec = sectionFor(item.number);
                return (
                  <div key={item.id}>
                    {sec && (
                      <div className="mb-2 mt-4 rounded-xl bg-violet-50 px-4 py-2.5 text-sm text-ink">
                        {sec.title && <p className="font-semibold">{sec.title}</p>}
                        {sec.instructions && <p>{sec.instructions}</p>}
                      </div>
                    )}
                    <Question done={false} item={item} sharedOptions={s.options ?? null} value={answers[item.id] ?? ""} onChange={(v) => set(item.id, v)} explLang="en" t={pt} />
                  </div>
                );
              })}
              <div className="flex items-center justify-between gap-3 pt-2">
                <button disabled={idx === 0} onClick={() => { setIdx(idx - 1); window.scrollTo({ top: 0 }); }} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50 disabled:opacity-40">
                  ← {t.prev}
                </button>
                <span className="text-xs text-muted">{fill(t.answered, { a: countAnswered(g), n: g.items.length })}</span>
                <button disabled={idx === groups.length - 1} onClick={() => { setIdx(idx + 1); window.scrollTo({ top: 0 }); }} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50 disabled:opacity-40">
                  {t.next} →
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
