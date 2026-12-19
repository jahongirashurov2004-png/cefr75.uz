"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Countdown to a deadline set by the server. The offset corrects a wrong clock on the student's
 * device, and `onEnd` runs once when the time is up.
 */
export function useExamClock(deadline: string | null, serverNow: number, onEnd: () => void) {
  const [remaining, setRemaining] = useState<number | null>(null);
  const offset = useRef<number | null>(null);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  }, [onEnd]);

  useEffect(() => {
    if (!deadline) return;
    const stop = new Date(deadline).getTime();
    offset.current ??= serverNow - Date.now();
    let fired = false;
    const tick = () => {
      const left = Math.max(0, stop - (Date.now() + (offset.current ?? 0)));
      setRemaining(left);
      if (left <= 0 && !fired) {
        fired = true;
        end.current();
      }
    };
    tick();
    const h = setInterval(tick, 1000);
    return () => clearInterval(h);
  }, [deadline, serverNow]);

  return remaining;
}

export const mmss = (ms: number | null) => (ms === null ? "…" : `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`);
