/**
 * Empty set for each official part, in the official format: question numbers, task types,
 * option letters, shared options, sections and the official instruction wording.
 * A teacher only fills in the texts, questions, keys and explanations.
 */
import { PART_FORMATS, type ContentItem } from "@/modules/practice/content-format";
import type { Stimulus } from "@/modules/practice/types";

export type StudioSet = {
  exam_part: string;
  level: "B1" | "B2" | "C1";
  title: string;
  instructions: { en: string };
  stimulus: Stimulus;
  transcript: string | null;
  items: ContentItem[];
};

export const PARTS = ["R1", "R2", "R3", "R4", "R5", "L1", "L2", "L3", "L4", "L5", "L6"] as const;
export type Part = (typeof PARTS)[number];

const LETTERS = "ABCDEFGHIJ".split("");
const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

export const OFFICIAL_INSTRUCTIONS: Record<Part, string> = {
  R1: "Read the text. Fill in each gap with ONE word. You must use a word which is somewhere in the rest of the text.",
  R2: "Read the texts 7–14 and the statements A–J. Decide which text matches the situation described in the statements. Each statement can be used ONCE only. There are TWO extra statements which you do not need to use.",
  R3: "Read the text and choose the correct heading for each paragraph from the list of headings below. There are more headings than paragraphs, so you will not use all of them. You cannot use any heading more than once.",
  R4: "Read the following text for questions 21–29.",
  R5: "Read the following text for questions 30–35.",
  L1: "You will hear some sentences. You will hear each sentence twice. Choose the correct reply to each sentence (A, B or C).",
  L2: "You will hear someone giving a talk. For each question, fill in the missing information in the numbered space. Write ONE WORD and/or A NUMBER for each answer.",
  L3: "You will hear people speaking in different situations. Match each speaker (15–18) to the place where the speaker is (A–F). There are TWO EXTRA places which you do not need to use.",
  L4: "You will hear someone giving a talk. Label the places (19–23) on the map (A–H). There are THREE extra options which you do not need to use.",
  L5: "You will hear three extracts. Choose the correct answer (A, B or C) for each question (24–29). There are TWO questions for each extract.",
  L6: "You will hear a part of a lecture. For each question, fill in the missing information in the numbered space. Write no more than ONE WORD for each answer.",
};

const SECTIONS: Partial<Record<Part, Stimulus["sections"]>> = {
  R4: [
    { from: 21, to: 24, instructions: "For questions 21–24, choose the correct answer A, B, C or D." },
    { from: 25, to: 29, instructions: "For questions 25–29, decide if the following statements agree with the information given in the text." },
  ],
  R5: [
    { from: 30, to: 33, instructions: "For questions 30–33, fill in the missing information in the numbered spaces. Write no more than ONE WORD and/or A NUMBER for each question." },
    { from: 34, to: 35, instructions: "For questions 34–35, choose the correct answer A, B, C or D." },
  ],
  L5: [
    { from: 24, to: 25, title: "Extract One", instructions: "" },
    { from: 26, to: 27, title: "Extract Two", instructions: "" },
    { from: 28, to: 29, title: "Extract Three", instructions: "" },
  ],
};

const OPTIONS_TITLE: Partial<Record<Part, string>> = { R2: "Statements", R3: "List of headings", L3: "Places", L4: "Letters on the map" };

function defaultStem(part: Part, n: number, index: number): string | undefined {
  if (part === "R2") return `Text ${n}`;
  if (part === "R3") return `Paragraph ${ROMAN[index]}`;
  if (part === "L3") return `Speaker ${index + 1}`;
  return undefined;
}

export function blankSet(part: Part): StudioSet {
  const fmt = PART_FORMATS[part];
  const stimulus: Stimulus = {};
  if (["R1", "R3", "R4", "R5", "L2", "L4", "L6"].includes(part)) stimulus.title = "";
  if (["R1", "R4", "R5", "L2", "L6"].includes(part)) stimulus.passage = "";
  if (part === "R2") stimulus.texts = Array.from({ length: 8 }, (_, i) => ({ number: 7 + i, title: "", body: "" }));
  if (part === "R3") stimulus.paragraphs = ROMAN.map((label) => ({ label, text: "" }));
  if (fmt.sharedOptions) {
    stimulus.optionsTitle = OPTIONS_TITLE[part];
    stimulus.options = LETTERS.slice(0, fmt.sharedOptions).map((key) => ({ key, text: part === "L4" ? key : "" }));
  }
  if (SECTIONS[part]) stimulus.sections = SECTIONS[part]!.map((x) => ({ ...x }));

  const items: ContentItem[] = [];
  for (let n = fmt.first, i = 0; n <= fmt.last; n++, i++) {
    const t = fmt.types.find((x) => n >= x.from && n <= x.to)!;
    const item: ContentItem = { number: n, task_type: t.type, explanation: { uz: "", ru: "", en: "" } };
    const stem = defaultStem(part, n, i);
    if (stem !== undefined) item.stem = stem;
    else if (t.type !== "choose_reply") item.stem = "";
    if (t.options) item.options = LETTERS.slice(0, t.options).map((key) => ({ key, text: "" }));
    if (t.type === "gap_fill_open") {
      item.accepted = [""];
      item.rule = fmt.rule;
    } else item.correct = "";
    items.push(item);
  }

  return {
    exam_part: part,
    level: part === "R5" ? "C1" : ["R3", "R4", "L5", "L6"].includes(part) ? "B2" : "B1",
    title: "",
    instructions: { en: OFFICIAL_INSTRUCTIONS[part] },
    stimulus,
    transcript: part.startsWith("L") ? "" : null,
    items,
  };
}
