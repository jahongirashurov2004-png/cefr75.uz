/**
 * Grammar answer marking — pure and tested. Students are not punished for capital letters,
 * curly vs straight apostrophes, extra spaces or a missing full stop.
 */
export type GrammarKind = "choose" | "gap" | "error" | "order";

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u2018\u2019\u02bc`´]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .replace(/\s+([,.!?;:])/g, "$1")
    .trim()
    .replace(/[.!?]+$/, "")
    .trim();
}

/** For word-order tasks punctuation does not count at all: only the order of the words. */
const wordsOnly = (s: string) => normalize(s).replace(/[,.!?;:"]/g, "").replace(/\s+/g, " ").trim();

export function markGrammar(kind: GrammarKind, answer: string | undefined, accepted: readonly string[]): boolean {
  if (!answer || !answer.trim()) return false;
  if (kind === "order") return accepted.some((a) => wordsOnly(a) === wordsOnly(answer));
  return accepted.some((a) => normalize(a) === normalize(answer));
}

/** Words of a sentence for the "tap the mistake" task (punctuation stays attached to its word). */
export const tokens = (sentence: string) => sentence.split(/\s+/).filter(Boolean);
/** A tapped token, compared without its punctuation. */
export const bareToken = (t: string) => t.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, "");

export type GrammarResult = { id: string; correct: boolean; answers: string[]; explanation: Record<string, string> | null };

export function percent(results: { correct: boolean }[]): number {
  return results.length ? Math.round((100 * results.filter((r) => r.correct).length) / results.length) : 0;
}
