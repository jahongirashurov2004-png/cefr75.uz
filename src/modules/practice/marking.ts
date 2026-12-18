/**
 * Marking engine for the 6 auto-marked task types (Stage 1 spec, B11).
 * Pure functions: no database access, fully unit-tested.
 */
export type TaskType = "choose_reply" | "gap_fill_open" | "matching_with_extras" | "map_labelling" | "mcq" | "tfni";

export type ItemKey = {
  correct_option: string | null;
  accepted_answers: string[];
  word_limit_rule: string | null;
};

export type MarkResult = {
  correct: boolean;
  /** Why an answer was rejected, when it is not simply wrong. */
  reason?: "empty" | "word_limit";
};

/** Lower-case, unify quotes/dashes, collapse spaces, drop surrounding punctuation. */
export function normalizeAnswer(raw: string): string {
  return raw
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’ʻʼ`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐‑‒–—]/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^["'.,;:!?()]+|["'.,;:!?()]+$/g, "")
    .trim();
}

const NUMBER_TOKEN = /^[£$€]?\d+([.,:/]\d+)*(%|st|nd|rd|th|am|pm)?$/i;

/** Counts words and numbers in an answer, for the official word-limit rules. */
export function countTokens(answer: string): { words: number; numbers: number } {
  const tokens = normalizeAnswer(answer).split(" ").filter(Boolean);
  let words = 0;
  let numbers = 0;
  for (const t of tokens) {
    if (NUMBER_TOKEN.test(t)) numbers++;
    else words++;
  }
  return { words, numbers };
}

const WORD_NUMBERS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };

/**
 * Checks an answer against a rule such as "ONE WORD", "ONE WORD and/or A NUMBER",
 * "NO MORE THAN TWO WORDS", "NO MORE THAN TWO WORDS AND/OR A NUMBER". Unknown rules pass.
 */
export function withinWordLimit(answer: string, rule: string | null | undefined): boolean {
  if (!rule) return true;
  const r = rule.toLowerCase();
  const m = r.match(/\b(one|two|three|four|five)\s+words?\b/);
  if (!m) return true;
  const maxWords = WORD_NUMBERS[m[1]];
  const allowsNumber = /and\/or a number|and\/or one number|or a number/.test(r);
  const { words, numbers } = countTokens(answer);
  if (allowsNumber) return words <= maxWords && numbers <= 1 && words + numbers >= 1;
  // Without a number allowance, a number counts as a word.
  return words + numbers <= maxWords && words + numbers >= 1;
}

/** Splits "1 O'CLOCK / ONE / 1" style keys into separate accepted answers. */
export function expandAccepted(accepted: string[]): string[] {
  return accepted.flatMap((a) => a.split("/")).map(normalizeAnswer).filter(Boolean);
}

export function markItem(taskType: TaskType, answer: string | null | undefined, key: ItemKey): MarkResult {
  const given = (answer ?? "").trim();
  if (!given) return { correct: false, reason: "empty" };

  if (taskType === "gap_fill_open") {
    if (!withinWordLimit(given, key.word_limit_rule)) return { correct: false, reason: "word_limit" };
    const accepted = new Set(expandAccepted(key.accepted_answers));
    return { correct: accepted.has(normalizeAnswer(given)) };
  }

  // Option-based types: compare letters / option keys exactly (case-insensitive).
  const correct = (key.correct_option ?? "").trim().toUpperCase();
  return { correct: correct !== "" && given.toUpperCase() === correct };
}

export function scoreAll(
  items: { id: string; task_type: TaskType }[],
  answers: Record<string, string | undefined>,
  keys: Record<string, ItemKey>,
) {
  const results: Record<string, MarkResult> = {};
  let score = 0;
  for (const item of items) {
    const key = keys[item.id];
    const r = key ? markItem(item.task_type, answers[item.id], key) : { correct: false };
    results[item.id] = r;
    if (r.correct) score++;
  }
  return { results, score, max: items.length };
}
