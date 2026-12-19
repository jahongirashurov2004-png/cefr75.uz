/** Content library: one document format per kind — the same format as the files in content/. */
import { validateTopic, type GrammarTopicFile } from "@/modules/grammar/validate";
import { validateSpeakingSet, validateWritingSet, type SpeakingSetFile, type WritingSetFile } from "@/modules/content-import/ws-validate";
import { gapSentence } from "@/modules/vocab/srs";

export type LibraryKind = "writing" | "speaking" | "grammar" | "vocab";
export const LIBRARY_KINDS: readonly LibraryKind[] = ["writing", "speaking", "grammar", "vocab"];
export const isLibraryKind = (k: string): k is LibraryKind => (LIBRARY_KINDS as readonly string[]).includes(k);

export type VocabWordFile = { word: string; pos: string; ipa: string; level: string; uz: string; ru: string; def: string; ex: string; col?: string[]; syn?: string[] };
export type VocabListFile = { topic: string; title?: { en?: string; uz?: string; ru?: string }; words: VocabWordFile[] };

export type LibraryDoc = { writing: WritingSetFile; speaking: SpeakingSetFile; grammar: GrammarTopicFile; vocab: VocabListFile };

export function validateVocabList(v: VocabListFile, minWords = 1): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9_-]{1,40}$/.test(v.topic ?? "")) p.push("topic: use small letters, numbers and - only");
  if (v.title && !(v.title.en && v.title.uz && v.title.ru)) p.push("name of the list needs en/uz/ru");
  if (v.words.length < minWords) p.push(`at least ${minWords} words`);
  const seen = new Set<string>();
  for (const w of v.words) {
    const name = w.word || "(empty)";
    if (!w.word?.trim() || !w.pos || !w.uz || !w.ru || !w.def || !w.ex) p.push(`${name}: fill in the word, part of speech, translations, definition and example`);
    if (w.ipa && !w.ipa.startsWith("/")) p.push(`${name}: IPA should look like /ˈwɜːd/`);
    if (!["A2", "B1", "B2", "C1"].includes(w.level)) p.push(`${name}: level A2–C1`);
    if (w.word && w.ex && !gapSentence(w.ex, w.word)) p.push(`${name}: the example must contain the word (needed for the gap fill)`);
    const k = (w.word ?? "").toLowerCase().trim();
    if (k && seen.has(k)) p.push(`${name}: appears twice`);
    seen.add(k);
  }
  return p;
}

/** All checks for a document; the same checks run for files, for the editor and before publishing. */
export function validateDoc<K extends LibraryKind>(kind: K, doc: LibraryDoc[K], fileExists: (path: string) => boolean = () => true): string[] {
  if (kind === "writing") return validateWritingSet(doc as WritingSetFile);
  if (kind === "speaking") return validateSpeakingSet(doc as SpeakingSetFile, (path) => path.includes("asset:") || fileExists(path));
  if (kind === "grammar") return validateTopic(doc as GrammarTopicFile);
  return validateVocabList(doc as VocabListFile);
}

export function blankDoc<K extends LibraryKind>(kind: K, slug: string): LibraryDoc[K] {
  const m3 = { en: "", uz: "", ru: "" };
  const docs: LibraryDoc = {
    writing: {
      slug,
      title: "",
      level: "B2",
      context: "",
      input_text: "",
      action_points: ["", "", ""],
      discussion_question: "",
      tasks: [
        { part: "1.1", instructions: "", min_words: 50, max_words: 50, register: "informal", max_mark: 5 },
        { part: "1.2", instructions: "", min_words: 120, max_words: 150, register: "formal", max_mark: 5 },
        { part: "2", instructions: "", min_words: 180, max_words: 200, register: "neutral", max_mark: 6 },
      ],
    },
    speaking: {
      slug,
      title: "",
      topic: "",
      media_dir: "",
      tasks: [
        { part: "1.1", max_mark: 5, prep_seconds: 0, questions: [{ text: "", speak_seconds: 30 }, { text: "", speak_seconds: 30 }, { text: "", speak_seconds: 30 }] },
        { part: "1.2", max_mark: 5, prep_seconds: 0, images: [], questions: [{ text: "", speak_seconds: 45 }, { text: "", speak_seconds: 30 }, { text: "", speak_seconds: 30 }] },
        { part: "2", max_mark: 5, prep_seconds: 60, total_seconds: 120, images: [], questions: [{ text: "" }, { text: "" }, { text: "" }] },
        { part: "3", max_mark: 6, prep_seconds: 60, total_seconds: 120, questions: [{ text: "Talk about both sides of this statement and give your own opinion." }], for_against: { statement: "", for: ["", ""], against: ["", ""] } },
      ],
    },
    grammar: { slug, level: "B1", position: 99, title: { ...m3 }, explanation: { ...m3 }, rules: [], examples: [], mistakes: [], practice: [], test: [] },
    vocab: { topic: slug, title: { ...m3 }, words: [] },
  };
  return docs[kind];
}

/** Rows copied from Excel / Google Sheets: word, part of speech, IPA, level, uz, ru, definition, example[, collocations]. */
export function parsePasted(text: string): VocabWordFile[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.split("\t").map((c) => c.trim()))
    .filter((c) => c[0])
    .map((c) => ({ word: c[0], pos: c[1] ?? "", ipa: c[2] ?? "", level: (c[3] || "B1").toUpperCase(), uz: c[4] ?? "", ru: c[5] ?? "", def: c[6] ?? "", ex: c[7] ?? "", col: c[8] ? c[8].split(/[;,]\s*/).filter(Boolean) : [] }));
}

