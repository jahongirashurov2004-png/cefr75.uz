/** Checks a grammar topic file before it is loaded (run by the test suite on every content file). */
import { bareToken, markGrammar, tokens, type GrammarKind } from "./marking";

type M3 = { en?: string; uz?: string; ru?: string };
export type GrammarExerciseFile = { kind: GrammarKind; prompt: string; options?: string[]; hint?: string; answers: string[]; explanation: M3 };
export type GrammarTopicFile = {
  slug: string;
  level: string;
  position: number;
  title: M3;
  explanation: M3;
  rules: { title: M3; form?: string; use: M3 }[];
  examples: { en: string; uz?: string; ru?: string }[];
  mistakes: { wrong: string; right: string; note: M3 }[];
  practice: GrammarExerciseFile[];
  test: GrammarExerciseFile[];
};

const three = (m: M3 | undefined) => !!m?.en?.trim() && !!m?.uz?.trim() && !!m?.ru?.trim();
const wordsOf = (s: string) => s.toLowerCase().replace(/[.,!?;:"]/g, "").split(/\s+/).filter(Boolean).sort().join(" ");

export function validateTopic(t: GrammarTopicFile): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9-]+$/.test(t.slug)) p.push("slug");
  if (!["A2", "B1", "B2", "C1"].includes(t.level)) p.push("level");
  if (!three(t.title)) p.push("title needs en/uz/ru");
  if (!three(t.explanation)) p.push("explanation needs en/uz/ru");
  t.rules.forEach((r, i) => (three(r.title) && three(r.use)) || p.push(`rule ${i + 1} needs en/uz/ru`));
  t.examples.forEach((e, i) => (e.en && e.uz && e.ru) || p.push(`example ${i + 1} needs en/uz/ru`));
  t.mistakes.forEach((m, i) => (m.wrong && m.right && three(m.note)) || p.push(`mistake ${i + 1} incomplete`));
  if (t.practice.length < 5) p.push("at least 5 practice questions");
  if (t.test.length < 5) p.push("at least 5 test questions");
  [...t.practice.map((e, i) => [`practice ${i + 1}`, e] as const), ...t.test.map((e, i) => [`test ${i + 1}`, e] as const)].forEach(([name, e]) => {
    if (!e.answers?.length) p.push(`${name}: no answer`);
    if (!three(e.explanation)) p.push(`${name}: explanation needs en/uz/ru`);
    const gaps = e.prompt.split("___").length - 1;
    if (e.kind === "choose") {
      if (gaps !== 1) p.push(`${name}: needs exactly one ___`);
      if ((e.options?.length ?? 0) < 2) p.push(`${name}: needs options`);
      if (!e.options?.includes(e.answers[0])) p.push(`${name}: answer is not an option`);
    }
    if (e.kind === "gap" && gaps !== 1) p.push(`${name}: needs exactly one ___`);
    if (e.kind === "error") {
      if (!tokens(e.prompt).some((w) => bareToken(w) === e.answers[0])) p.push(`${name}: the wrong word is not in the sentence`);
    }
    if (e.kind === "order") {
      if (wordsOf((e.options ?? []).join(" ")) !== wordsOf(e.answers[0])) p.push(`${name}: the words do not build the answer`);
      if (markGrammar("order", (e.options ?? []).join(" "), e.answers)) p.push(`${name}: the words are already in order`);
    }
  });
  return p;
}
