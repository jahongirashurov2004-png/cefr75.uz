"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Audio player. In exam mode (maxPlays set) the recording can be started a limited number of times
 * and cannot be paused or scrubbed, like the real exam. In practice mode it is a normal player.
 * In practice the limit is a client-side aid; in mock exams every play is first approved and counted by the server.
 */
export function AudioPlayer({
  src,
  maxPlays,
  labels,
  initialPlays = 0,
  onStart,
}: {
  src: string;
  maxPlays: number | null;
  labels: { playsLeft: string; play: string };
  /** Plays already used (mock exams: counted on the server, so a page refresh does not reset them). */
  initialPlays?: number;
  /** Mock exams: asks the server for permission before each play; false = no plays left. */
  onStart?: () => Promise<boolean>;
}) {
  const ref = useRef<HTMLAudioElement>(null);
  const [plays, setPlays] = useState(initialPlays);
  const [asking, setAsking] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const limited = maxPlays !== null;
  const left = limited ? Math.max(0, maxPlays - plays) : null;

  useEffect(() => {
    const a = ref.current;
    if (!a) return;
    const onTime = () => setProgress(a.duration ? a.currentTime / a.duration : 0);
    const onEnd = () => {
      setPlaying(false);
      setProgress(0);
    };
    a.addEventListener("timeupdate", onTime);
    a.addEventListener("ended", onEnd);
    return () => {
      a.removeEventListener("timeupdate", onTime);
      a.removeEventListener("ended", onEnd);
    };
  }, []);

  if (!limited) return <audio ref={ref} src={src} controls preload="metadata" className="w-full" />;

  async function start() {
    const a = ref.current;
    if (!a || playing || asking || left === 0) return;
    if (onStart) {
      setAsking(true);
      const allowed = await onStart();
      setAsking(false);
      if (!allowed) {
        setPlays(maxPlays ?? plays);
        return;
      }
    }
    a.currentTime = 0;
    void a.play();
    setPlays((p) => p + 1);
    setPlaying(true);
  }

  return (
    <div className="flex items-center gap-4">
      <audio ref={ref} src={src} preload="auto" />
      <button
        onClick={start}
        disabled={playing || asking || left === 0}
        className="grid h-12 w-12 place-items-center rounded-full bg-brand-600 text-lg text-white hover:bg-brand-700 disabled:opacity-50"
        aria-label={labels.play}
      >
        {playing ? "♪" : "▶"}
      </button>
      <div className="flex-1">
        <div className="h-2 overflow-hidden rounded-full bg-surface">
          <div className="h-full bg-brand-500 transition-all" style={{ width: `${progress * 100}%` }} />
        </div>
        <p className="mt-1.5 text-xs text-muted">
          {labels.playsLeft}: {left}
        </p>
      </div>
    </div>
  );
}
