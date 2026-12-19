"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { confirmRecording, finishMockSection, requestRecordingUpload } from "@/modules/exam/actions";
import type { SpeakingSetView } from "@/modules/exam/server";
import { createClient } from "@/lib/supabase/client";
import { useExamClock } from "./use-exam-clock";
import { fill, partInstructions, SpeakingMaterial } from "./shared";


/** The best recording format this browser can make (Chrome/Firefox: webm; Safari: mp4). */
export function pickMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  for (const m of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported?.(m)) return m;
  }
  return "";
}

/** The exam's start signal: a short two-tone chime made in the browser. */
export function chime(ctx: AudioContext | null) {
  if (!ctx) return;
  const t = ctx.currentTime;
  [880, 1320].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t + i * 0.18);
    g.gain.exponentialRampToValueAtTime(0.25, t + i * 0.18 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.18 + 0.3);
    o.connect(g).connect(ctx.destination);
    o.start(t + i * 0.18);
    o.stop(t + i * 0.18 + 0.32);
  });
}

type Slot = { taskIdx: number; index: number; seconds: number };
type Step = "intro" | "listen" | "prep" | "record";
const INTRO_MS = 6000;
const READ_MS = 4000;

export function SpeakingRunner({
  lang,
  attemptId,
  set,
  deadline,
  serverNow,
  recorded,
  t,
}: {
  lang: string;
  attemptId: string;
  set: SpeakingSetView;
  deadline: string | null;
  serverNow: number;
  recorded: string[];
  t: Record<string, string>;
}) {
  const slots = useMemo<Slot[]>(() => set.tasks.flatMap((tk, ti) => tk.recordings.map((r) => ({ taskIdx: ti, index: r.index, seconds: r.seconds }))), [set]);
  const already = useMemo(() => new Set(recorded), [recorded]);
  const keyOf = useCallback((s: Slot) => `${set.tasks[s.taskIdx].id}:${s.index}`, [set]);
  const nextOpen = useCallback((from: number) => {
    for (let i = from; i < slots.length; i++) if (!already.has(keyOf(slots[i]))) return i;
    return -1;
  }, [slots, already, keyOf]);

  const [started, setStarted] = useState(false);
  const [micError, setMicError] = useState(false);
  const [cur, setCur] = useState(() => nextOpen(0));
  const [step, setStep] = useState<Step>("intro");
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [pending, setPending] = useState(0);
  const [failed, setFailed] = useState<{ slot: Slot; blob: Blob; seconds: number }[]>([]);
  const [finishing, startFinish] = useTransition();

  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const recStart = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  const advanceRef = useRef<() => void>(() => {});
  const finished = useRef(false);
  const mime = useRef("");

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    stream.current?.getTracks().forEach((tr) => tr.stop());
    startFinish(async () => {
      await finishMockSection(lang, attemptId, {});
    });
  }, [lang, attemptId]);

  useExamClock(deadline, serverNow, finish);

  // Upload one answer: one-time link → private bucket → registered on the server. Three tries.
  const upload = useCallback(
    async (slot: Slot, blob: Blob, seconds: number) => {
      const taskId = set.tasks[slot.taskIdx].id;
      const type = (blob.type || mime.current || "audio/webm").split(";")[0];
      setPending((n) => n + 1);
      let ok = false;
      for (let tries = 0; tries < 3 && !ok; tries++) {
        try {
          const link = await requestRecordingUpload(attemptId, taskId, slot.index, type);
          if (!link.ok) break;
          const { error } = await createClient().storage.from("recordings").uploadToSignedUrl(link.path, link.token, blob, { contentType: type });
          if (!error) ok = (await confirmRecording(attemptId, taskId, slot.index, link.path, seconds)).ok;
        } catch {
          /* try again */
        }
        if (!ok) await new Promise((r) => setTimeout(r, 1500 * (tries + 1)));
      }
      if (!ok) setFailed((f) => [...f, { slot, blob, seconds }]);
      setPending((n) => n - 1);
    },
    [attemptId, set],
  );

  const go = useCallback(
    (i: number, s: Step) => {
      if (i < 0) {
        setCur(-1);
        return;
      }
      const slot = slots[i];
      const task = set.tasks[slot.taskIdx];
      const t0 = Date.now();
      setCur(i);
      setStep(s);
      setNow(t0);
      if (s === "intro") setEndsAt(t0 + INTRO_MS);
      else if (s === "listen") {
        const src = task.together ? (task.intro_audio_url ?? null) : (task.questions[slot.index]?.audio_url ?? null);
        if (src && audio.current) {
          setEndsAt(null);
          audio.current.src = src;
          audio.current.play().catch(() => setEndsAt(Date.now() + READ_MS));
        } else setEndsAt(t0 + (task.together ? READ_MS * 2 : READ_MS));
      } else if (s === "prep") setEndsAt(t0 + task.prep_seconds * 1000);
      else {
        chime(ctx.current);
        chunks.current = [];
        const rec = new MediaRecorder(stream.current!, mime.current ? { mimeType: mime.current } : undefined);
        rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
        recorder.current = rec;
        // start just after the chime, so it is not in the recording
        setTimeout(() => {
          recStart.current = Date.now();
          rec.start(1000);
        }, 500);
        setEndsAt(t0 + 500 + slot.seconds * 1000);
      }
    },
    [slots, set],
  );

  const advance = useCallback(() => {
    if (cur < 0) return;
    const slot = slots[cur];
    const task = set.tasks[slot.taskIdx];
    if (step === "intro") go(cur, "listen");
    else if (step === "listen") go(cur, task.together && task.prep_seconds > 0 ? "prep" : "record");
    else if (step === "prep") go(cur, "record");
    else {
      const rec = recorder.current;
      if (rec && rec.state !== "inactive") {
        rec.onstop = () => {
          const blob = new Blob(chunks.current, { type: rec.mimeType || mime.current });
          void upload(slot, blob, (Date.now() - recStart.current) / 1000);
        };
        rec.stop();
      }
      const n = nextOpen(cur + 1);
      if (n < 0) go(-1, "intro");
      else go(n, slots[n].taskIdx === slot.taskIdx ? "listen" : "intro");
    }
  }, [cur, step, slots, set, go, nextOpen, upload]);

  useEffect(() => {
    advanceRef.current = advance;
  }, [advance]);

  // The examiner's clock.
  useEffect(() => {
    if (!started || endsAt === null) return;
    const h = setInterval(() => {
      const n = Date.now();
      setNow(n);
      if (n >= endsAt) advance();
    }, 200);
    return () => clearInterval(h);
  }, [started, endsAt, advance]);

  // All answers recorded and uploaded: close the section.
  useEffect(() => {
    if (started && cur < 0 && pending === 0 && failed.length === 0) finish();
  }, [started, cur, pending, failed.length, finish]);

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((tr) => tr.stop());
      audio.current?.pause();
      void ctx.current?.close();
    },
    [],
  );

  const begin = async () => {
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      ctx.current = new AudioContext();
      mime.current = pickMime();
      // one player for the examiner's voice, created on the student's tap (needed on phones)
      audio.current = new Audio();
      audio.current.preload = "auto";
      audio.current.onended = () => advanceRef.current();
      setStarted(true);
      if (cur >= 0) {
        const first = slots[cur];
        const prev = cur > 0 ? slots[cur - 1] : null;
        go(cur, prev && prev.taskIdx === first.taskIdx ? "listen" : "intro");
      }
    } catch {
      setMicError(true);
    }
  };

  if (finishing) return <p className="rounded-card border border-line bg-white p-6 text-center text-sm">{t.sSubmitting}</p>;

  if (!started) {
    return (
      <div className="space-y-4 rounded-card border border-line bg-white p-6 text-center shadow-sm">
        <p className="text-sm text-muted">{cur > 0 ? t.sResume : t.sReady}</p>
        <button onClick={begin} className="rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700">
          🎙 {cur > 0 ? t.sContinue : t.sBegin}
        </button>
        {micError && <p className="text-sm text-danger-600">{t.sMicError}</p>}
      </div>
    );
  }

  if (cur < 0) {
    return (
      <div className="space-y-3 rounded-card border border-line bg-white p-6 text-center shadow-sm">
        <p className="font-semibold">{pending > 0 ? t.sUploading : failed.length ? t.sUploadFailed : t.sSubmitting}</p>
        {failed.length > 0 && pending === 0 && (
          <div className="flex justify-center gap-2">
            <button
              onClick={() => {
                const list = failed;
                setFailed([]);
                list.forEach((f) => void upload(f.slot, f.blob, f.seconds));
              }}
              className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white"
            >
              {t.sRetry}
            </button>
            <button onClick={() => { setFailed([]); }} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold">
              {t.sGiveUp}
            </button>
          </div>
        )}
      </div>
    );
  }

  const slot = slots[cur];
  const task = set.tasks[slot.taskIdx];
  const left = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - now) / 1000));
  const total = step === "record" ? slot.seconds : step === "prep" ? task.prep_seconds : null;
  const qNumber = set.tasks.slice(0, slot.taskIdx).reduce((n, tk) => n + tk.questions.length, 0) + (task.together ? 1 : slot.index + 1);

  return (
    <div className="space-y-5">
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-3 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="font-semibold">{fill(t.sPart, { n: task.part })}</span>
        <span className="text-sm text-muted">
          {task.together ? fill(t.sQuestionsTogether, { from: qNumber, to: qNumber + task.questions.length - 1 }) : fill(t.sQuestion, { n: qNumber })}
        </span>
        <span className="ml-auto text-xs text-muted">{pending > 0 ? t.sSaving : ""}</span>
      </div>

      {step === "intro" ? (
        <div className="rounded-card border border-brand-100 bg-brand-50 p-6">
          <p className="text-lg font-bold text-brand-700">{fill(t.sPart, { n: task.part })}</p>
          <p className="mt-2 text-sm leading-6 text-ink">{partInstructions(task, t)}</p>
        </div>
      ) : (
        <SpeakingMaterial task={task} qIndex={task.together ? null : slot.index} t={t} />
      )}

      <div
        className={`flex items-center gap-4 rounded-card border p-4 ${step === "record" ? "border-danger-600 bg-danger-50" : step === "prep" ? "border-violet-500 bg-violet-50" : "border-line bg-white"}`}
        aria-live="polite"
      >
        <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-full font-mono text-xl font-bold tabular-nums ${step === "record" ? "bg-danger-600 text-white" : "bg-surface"}`}>
          {left ?? "🔊"}
        </span>
        <div className="flex-1">
          <p className="font-semibold">
            {step === "intro" ? t.sGetReady : step === "listen" ? t.sListen : step === "prep" ? t.sPrepare : t.sSpeakNow}
          </p>
          {total !== null && left !== null && (
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
              <div className={`h-full ${step === "record" ? "bg-danger-600" : "bg-violet-500"}`} style={{ width: `${(100 * (total - left)) / total}%` }} />
            </div>
          )}
        </div>
        {step === "record" && (
          <button onClick={() => advance()} className="rounded-xl border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-surface">
            {t.sDone}
          </button>
        )}
      </div>
    </div>
  );
}
