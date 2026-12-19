"use client";

import { useEffect, useRef, useState } from "react";
import { pickMime } from "./speaking-runner";

/** Before Speaking: what happens, a microphone test, then Start (or finish without Speaking). */
export function SpeakingStart({
  startAction,
  skipAction,
  canSkip,
  t,
}: {
  startAction: () => Promise<void>;
  skipAction: () => Promise<void>;
  canSkip: boolean;
  t: Record<string, string>;
}) {
  const [state, setState] = useState<"idle" | "testing" | "recorded" | "error">("idle");
  const [level, setLevel] = useState(0);
  const [heard, setHeard] = useState(false);
  const [playback, setPlayback] = useState<string | null>(null);
  const cleanup = useRef<() => void>(() => {});

  useEffect(() => () => cleanup.current(), []);
  useEffect(() => () => {
    if (playback) URL.revokeObjectURL(playback);
  }, [playback]);

  const test = async () => {
    cleanup.current();
    setHeard(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let raf = 0;
      const loop = () => {
        an.getByteTimeDomainData(buf);
        let peak = 0;
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128));
        const l = Math.min(1, peak / 64);
        setLevel(l);
        if (l > 0.15) setHeard(true);
        raf = requestAnimationFrame(loop);
      };
      loop();
      const mime = pickMime();
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = () => {
        setPlayback(URL.createObjectURL(new Blob(chunks, { type: rec.mimeType })));
        setState("recorded");
      };
      cleanup.current = () => {
        cancelAnimationFrame(raf);
        if (rec.state !== "inactive") rec.stop();
        stream.getTracks().forEach((tr) => tr.stop());
        void ctx.close();
        setLevel(0);
      };
      setState("testing");
      rec.start();
      setTimeout(() => cleanup.current(), 4000);
    } catch {
      setState("error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-card border border-line bg-white p-6 shadow-sm">
        <h2 className="text-lg font-bold">{t.sAboutTitle}</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm leading-6">
          <li>{t.sAbout1}</li>
          <li>{t.sAbout2}</li>
          <li>{t.sAbout3}</li>
          <li>{t.sAbout4}</li>
        </ul>
      </div>

      <div className="rounded-card border border-line bg-white p-6 shadow-sm">
        <h2 className="font-semibold">{t.sMicTitle}</h2>
        <p className="mt-1 text-sm text-muted">{t.sMicHelp}</p>
        <div className="mt-4 flex flex-wrap items-center gap-4">
          <button onClick={test} disabled={state === "testing"} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50 disabled:opacity-50">
            🎙 {state === "testing" ? t.sMicTesting : t.sMicTest}
          </button>
          <div className="h-3 w-48 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className="h-full bg-mint-600 transition-[width]" style={{ width: `${Math.round(level * 100)}%` }} />
          </div>
          {playback && (
            <audio src={playback} controls className="h-10" />
          )}
        </div>
        {state === "error" && <p className="mt-3 text-sm text-danger-600">{t.sMicError}</p>}
        {state === "recorded" && <p className={`mt-3 text-sm ${heard ? "text-mint-600" : "text-danger-600"}`}>{heard ? t.sMicOk : t.sMicQuiet}</p>}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <form action={startAction}>
          <button className="rounded-xl bg-brand-600 px-6 py-3 font-semibold text-white hover:bg-brand-700">{t.sStart}</button>
        </form>
        {canSkip && (
          <form
            action={skipAction}
            onSubmit={(e) => {
              if (!confirm(t.sSkipConfirm)) e.preventDefault();
            }}
          >
            <button className="rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold hover:bg-surface">{t.sSkip}</button>
          </form>
        )}
        <p className="w-full text-xs text-muted">{t.sLater}</p>
      </div>
    </div>
  );
}
