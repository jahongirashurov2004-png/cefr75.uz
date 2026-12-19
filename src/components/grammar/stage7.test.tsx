import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import en from "@/i18n/dictionaries/en.json";
import uz from "@/i18n/dictionaries/uz.json";
import type { GrammarTopicView } from "@/modules/grammar/queries";
import type { GrammarTopicFile } from "@/modules/grammar/validate";

vi.mock("@/modules/grammar/actions", () => ({ checkGrammar: vi.fn(), submitGrammarTest: vi.fn() }));
vi.mock("@/modules/vocab/actions", () => ({ startLearning: vi.fn(), setNotebook: vi.fn(), saveNote: vi.fn(), gradeWord: vi.fn(), recordVocabSession: vi.fn() }));
const strip = (h: string) => h.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");

const file = JSON.parse(readFileSync("content/grammar/04-conditionals-0-1-2.json", "utf8")) as GrammarTopicFile;
const ex = (section: "practice" | "test") =>
  file[section].map((e, i) => ({ id: `${section}-${i}`, section, position: i + 1, kind: e.kind, prompt: e.prompt, options: e.options ?? [], hint: e.hint ?? null }));
const topic: GrammarTopicView = {
  id: "t",
  slug: file.slug,
  level: file.level,
  title: file.title,
  explanation: file.explanation,
  rules: file.rules,
  examples: file.examples,
  mistakes: file.mistakes,
  practice: ex("practice"),
  test: ex("test"),
};

describe("grammar lesson", () => {
  it("shows the Uzbek explanation, rules, examples with translation, mistakes, practice and the mini-test — and never the answers", async () => {
    const { GrammarLesson } = await import("./grammar-lesson");
    const html = strip(renderToString(<GrammarLesson topic={topic} initialLang="uz" t={uz.grammar as unknown as Record<string, string>} isStudent />));
    expect(html).toContain("Shart gap ikki qismdan iborat");
    expect(html).toContain("If + past, would + V1");
    expect(html).toContain("Ertaroq tugatsam");
    expect(html).toContain("If it will rain, we will stay at home.");
    expect(html).toContain(uz.grammar.miniTest);
    // answers live only in grammar_keys: the page must not contain an explanation of a question
    expect(html).not.toContain(file.practice[0].explanation.uz);
  });
  it("word-order questions show the words as tiles", async () => {
    const { ExerciseInput } = await import("./grammar-lesson");
    const order = topic.practice.find((e) => e.kind === "order")!;
    const html = strip(renderToString(<ExerciseInput ex={order} value="" onChange={() => {}} disabled={false} t={en.grammar as unknown as Record<string, string>} />));
    for (const w of order.options) expect(html).toContain(`>${w}<`);
  });
});

describe("vocabulary screens", () => {
  const words = (JSON.parse(readFileSync("content/vocab/education.json", "utf8")) as { words: { word: string; pos: string; ipa: string; level: string; uz: string; ru: string; def: string; ex: string; col: string[] }[] }).words.map((w, i) => ({
    id: `w${i}`,
    word: w.word,
    part_of_speech: w.pos,
    translation: { uz: w.uz, ru: w.ru },
    definition: w.def,
    example: w.ex,
    synonyms: [],
    collocations: w.col,
    ipa: w.ipa,
    level: w.level,
    topic: "education",
  }));
  it("word list shows Uzbek translations and lets a student start learning", async () => {
    const { WordList } = await import("@/components/vocab/word-list");
    const html = strip(renderToString(<WordList lang="uz" topic="education" words={words.map((w) => ({ ...w, card: null }))} tl="uz" t={uz.vocab as unknown as Record<string, string>} />));
    expect(html).toContain("o‘quv dasturi");
    expect(html).toContain(uz.vocab.learnThese);
  });
  it("offers four activities", async () => {
    const { VocabActivities } = await import("@/components/vocab/activities");
    const html = strip(renderToString(<VocabActivities topic="education" words={words} tl="ru" t={en.vocab as unknown as Record<string, string>} />));
    for (const k of ["flashcards", "meaning", "spelling", "gapFill"] as const) expect(html).toContain(en.vocab[k]);
  });
  it("review with nothing due says so", async () => {
    const { ReviewSession } = await import("@/components/vocab/review");
    expect(strip(renderToString(<ReviewSession cards={[]} tl="uz" t={en.vocab as unknown as Record<string, string>} />))).toContain(en.vocab.nothingDue);
  });
});
