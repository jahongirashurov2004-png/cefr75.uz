"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { confirmPracticeRecording, requestPracticeUpload, submitPractice } from "@/modules/wsp/actions";
import type { SpeakingSetView, SpeakingTaskView } from "@/modules/exam/server";
import { createClient } from "@/lib/supabase/client";
import { fill, partInstructions, SpeakingMaterial } from "@/components/mock/shared";
import { chime, pickMime } from "@/components/mock/speaking-runner";
import { speak } from "@/components/vocab/shared";

/** Current time, for event handlers (kept outside the component body). */
const clock = () => Date.now();

type Slot = { task: SpeakingTaskView; index: number; seconds: number };
type Phase = { key: string; kind: "prep" | "record"; ends: number } | null;

/** What the examiner says for a question: the recorded audio, or the device's English voice. */
function playQuestion(task: SpeakingTaskView, index: number, audio: HTMLAudioElement | null) {
  const src = task.together ? task.intro_audio_url : task.questions[index]?.audio_url;
  if (src && audio) {
    audio.src = src;
    void audio.play();
    return;
  }
  const text = task.together
    ? [task.for_against?.statement, ...task.questions.map((q) => q.text)].filter(Boolean).join(". ")
    : task.questions[index]?.text ?? "";
  speak(text);
}

export function SpeakingPractice({ lang, id, set, parts, saved, t }: { lang: string; id: string; set: SpeakingSetView; parts: string[]; saved: Record<string, { url: string | null; seconds: number | null }>; t: Record<string, string> }) {
  const tasks = set.tasks.filter((x) => parts.includes(x.part));
  const slots: Slot[] = tasks.flatMap((task) => task.recordings.map((r) => ({ task, index: r.index, seconds: r.seconds })));
  const [done, setDone] = useState<Record<string, { url: string | null; seconds: number | null }>>(saved);
  const [takes, setTakes] = useState<Record<string, { blob: Blob; url: string; seconds: number }>>({});
  const [phase, setPhase] = useState<Phase>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sending, startSend] = useTransition();
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const started = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const keyOf = (s: Slot) => `${s.task.id}:${s.index}`;

  const stopRecording = useCallback(() => {
    const r = rec.current;
    if (r && r.state !== "inactive") r.stop();
    setPhase(null);
  }, []);

  useEffect(() => {
    if (!phase) return;
    const h = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= phase.ends) {
        if (phase.kind === "record") stopRecording();
        else setPhase(null);
      }
    }, 200);
    return () => clearInterval(h);
  }, [phase, stopRecording]);

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((x) => x.stop());
      void ctx.current?.close();
    },
    [],
  );

  const record = async (s: Slot) => {
    setErr(null);
    try {
      if (!stream.current) stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      ctx.current ??= new AudioContext();
    } catch {
      setErr(t.sMicError);
      return;
    }
    chime(ctx.current);
    const mime = pickMime();
    const r = new MediaRecorder(stream.current, mime ? { mimeType: mime } : undefined);
    chunks.current = [];
    r.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: (r.mimeType || mime || "audio/webm").split(";")[0] });
      const seconds = (Date.now() - started.current) / 1000;
      setTakes((x) => ({ ...x, [keyOf(s)]: { blob, url: URL.createObjectURL(blob), seconds } }));
    };
    rec.current = r;
    setTimeout(() => {
      started.current = Date.now();
      r.start(1000);
    }, 500);
    const n = clock();
    setNow(n);
    setPhase({ key: keyOf(s), kind: "record", ends: n + 500 + s.seconds * 1000 });
  };

  const keep = async (s: Slot) => {
    const take = takes[keyOf(s)];
    if (!take) return;
    setBusy(keyOf(s));
    setErr(null);
    try {
      const link = await requestPracticeUpload(id, s.task.id, s.index, take.blob.type);
      if (!link.ok) throw new Error("link");
      const { error } = await createClient().storage.from("recordings").uploadToSignedUrl(link.path, link.token, take.blob, { contentType: take.blob.type });
      if (error) throw error;
      const ok = (await confirmPracticeRecording(id, s.task.id, s.index, link.path, take.seconds)).ok;
      if (!ok) throw new Error("confirm");
      setDone((d) => ({ ...d, [keyOf(s)]: { url: take.url, seconds: take.seconds } }));
      setTakes((x) => {
        const c = { ...x };
        delete c[keyOf(s)];
        return c;
      });
    } catch {
      setErr(t.sUploadFailed);
    }
    setBusy(null);
  };

  const left = phase ? Math.max(0, Math.ceil((phase.ends - now) / 1000)) : 0;
  const savedCount = Object.keys(done).filter((k) => slots.some((s) => keyOf(s) === k)).length;

  return (
    <div className="space-y-5">
      <audio ref={audio} className="hidden" />
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="text-sm text-muted">{fill(t.savedOf, { n: savedCount, of: slots.length })}</span>
        {err && <span className="text-sm text-danger-600">{err}</span>}
        <button
          disabled={sending || savedCount === 0 || !!phase}
          onClick={() => {
            if (confirm(savedCount < slots.length ? t.sendPartialConfirm : t.sendConfirm)) startSend(async () => submitPractice(lang, id));
          }}
          className="ml-auto rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {sending ? t.sending : t.send}
        </button>
      </div>

      {tasks.map((task) => (
        <section key={task.id} className="space-y-3 rounded-card border border-line bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">{fill(t.sPart, { n: task.part })}</h2>
          <p className="text-sm text-muted">{partInstructions(task, t)}</p>
          <SpeakingMaterial task={{ ...task, together: true }} qIndex={null} t={t} />
          {task.recordings.map((r) => {
            const s: Slot = { task, index: r.index, seconds: r.seconds };
            const k = keyOf(s);
            const active = phase?.key === k;
            const take = takes[k];
            const have = done[k];
            return (
              <div key={k} className={`rounded-xl border p-3 ${active ? (phase?.kind === "record" ? "border-danger-600 bg-danger-50" : "border-violet-500 bg-violet-50") : "border-line"}`}>
                <p className="text-sm font-semibold">{task.together ? t.sAnswer : task.questions[r.index]?.text}</p>
                <p className="text-xs text-muted">{fill(t.timeAllowed, { n: r.seconds })}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <button type="button" disabled={!!phase} onClick={() => playQuestion(task, r.index, audio.current)} className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm hover:bg-surface disabled:opacity-40">
                    🔊 {t.hearQuestion}
                  </button>
                  {task.prep_seconds > 0 && !active && (
                    <button
                      type="button"
                      disabled={!!phase}
                      onClick={() => {
                        const n = Date.now();
                        setNow(n);
                        setPhase({ key: k, kind: "prep", ends: n + task.prep_seconds * 1000 });
                      }}
                      className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm hover:bg-surface disabled:opacity-40"
                    >
                      ⏱ {fill(t.prepare, { n: task.prep_seconds })}
                    </button>
                  )}
                  {active ? (
                    <>
                      <span className={`rounded-lg px-3 py-1 font-mono font-bold tabular-nums ${phase?.kind === "record" ? "bg-danger-600 text-white" : "bg-violet-500 text-white"}`}>
                        {phase?.kind === "record" ? "● " : ""}
                        {left}s
                      </span>
                      {phase?.kind === "record" ? (
                        <button type="button" onClick={stopRecording} className="rounded-lg bg-white px-3 py-1.5 text-sm font-semibold shadow-sm">
                          ■ {t.sDone}
                        </button>
                      ) : (
                        <button type="button" onClick={() => setPhase(null)} className="rounded-lg bg-white px-3 py-1.5 text-sm shadow-sm">
                          {t.skipPrep}
                        </button>
                      )}
                    </>
                  ) : (
                    <button type="button" disabled={!!phase || busy === k} onClick={() => record(s)} className="rounded-lg bg-danger-600 px-3 py-1.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-40">
                      ● {take || have ? t.recordAgain : t.record}
                    </button>
                  )}
                </div>
                {take && !active && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-surface p-2">
                    <audio controls src={take.url} className="h-9 max-w-full" />
                    <button type="button" disabled={busy === k} onClick={() => keep(s)} className="rounded-lg bg-mint-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50">
                      {busy === k ? t.saving : `✓ ${t.keepTake}`}
                    </button>
                  </div>
                )}
                {have && !take && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-mint-600">
                    ✓ {t.savedTake}
                    {have.url && <audio controls preload="none" src={have.url} className="h-9 max-w-full" />}
                  </div>
                )}
              </div>
            );
          })}
        </section>
      ))}
    </div>
  );
}
