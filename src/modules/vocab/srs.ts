/**
 * Spaced repetition (a simplified SM-2, as in Anki). Pure and tested.
 * The student rates each card: Again, Hard, Good, Easy. Words they know come back less often.
 */
export type Grade = "again" | "hard" | "good" | "easy";
export type Card = { ease: number; interval_days: number; repetitions: number };
export type Next = Card & { due_at: string };

const DAY = 86_400_000;
export const MIN_EASE = 1.3;
export const MAX_INTERVAL = 365;

export function schedule(card: Card, grade: Grade, now: Date = new Date()): Next {
  const reps = card.repetitions;
  let { ease, interval_days: interval } = card;
  if (grade === "again") {
    ease = Math.max(MIN_EASE, ease - 0.2);
    // see it again in 10 minutes, in this or the next session
    return { ease: round(ease), interval_days: 0, repetitions: 0, due_at: new Date(now.getTime() + 10 * 60_000).toISOString() };
  }
  if (grade === "hard") {
    ease = Math.max(MIN_EASE, ease - 0.15);
    interval = Math.max(1, Math.round(interval * 1.2));
  } else if (grade === "good") {
    interval = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(interval * ease);
  } else {
    interval = reps === 0 ? 4 : Math.round(Math.max(interval, 1) * ease * 1.3);
    ease = ease + 0.15;
  }
  interval = Math.min(MAX_INTERVAL, Math.max(1, interval));
  return { ease: round(ease), interval_days: interval, repetitions: reps + 1, due_at: new Date(now.getTime() + interval * DAY).toISOString() };
}

const round = (x: number) => Math.round(x * 100) / 100;

/** A word counts as "learned" once it has been answered correctly with a gap of 3 days or more. */
export const isLearned = (c: Card) => c.interval_days >= 3;

/** Distractors for a multiple-choice question: other words, stable for the same seed. */
export function pickOptions<T>(correct: T, pool: readonly T[], n: number, seed: number): T[] {
  const others = pool.filter((x) => x !== correct);
  const rnd = mulberry32(seed);
  const shuffled = [...others].sort(() => rnd() - 0.5).slice(0, n - 1);
  const all = [...shuffled, correct];
  return all.sort(() => rnd() - 0.5);
}

export function mulberry32(a: number) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hide the word in its example sentence ("She ___ a degree in law"). Also hides simple endings (-s, -ed, -ing). */
export function gapSentence(example: string, word: string): string | null {
  const w = word.toLowerCase().split(" ")[0];
  const stem = w.replace(/e$/, "");
  const re = new RegExp(`\\b(${escape(w)}|${escape(stem)})(s|es|d|ed|ing|ly)?\\b`, "i");
  if (word.includes(" ")) {
    const re2 = new RegExp(escape(word), "i");
    return re2.test(example) ? example.replace(re2, "_____") : null;
  }
  return re.test(example) ? example.replace(re, "_____") : null;
}
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
