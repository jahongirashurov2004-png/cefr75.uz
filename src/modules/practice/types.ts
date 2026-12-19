import type { TaskType } from "./marking";

export type Multi = { uz?: string; ru?: string; en?: string };
export type OptionDef = { key: string; text: string };

/** Shape of item_groups.stimulus (one shape for every official part). */
export type Stimulus = {
  /** Text title shown above the passage. */
  title?: string;
  /** Main text. Paragraphs separated by a blank line. Gaps written as (1), (2)… */
  passage?: string;
  /** Labelled paragraphs (Reading Part 3 headings). */
  paragraphs?: { label: string; text: string }[];
  /** Short numbered texts (Reading Part 2). */
  texts?: { number: number; title?: string; body: string }[];
  /** Shared lettered options (statements, headings, places, map letters). */
  options?: OptionDef[];
  optionsTitle?: string;
  /** Sub-sections with their own instructions, e.g. R4: Q21–24 MCQ, Q25–29 T/F/NI. */
  sections?: { from: number; to: number; instructions: string; title?: string }[];
};

export type PracticeItem = {
  id: string;
  number: number;
  task_type: TaskType;
  stem: string | null;
  options: OptionDef[] | null;
  /** Practice only: where to look or listen (never the answer). */
  hint?: Multi | null;
};

export type PracticeGroup = {
  id: string;
  skill: "reading" | "listening";
  exam_part: string;
  level: string | null;
  title: string | null;
  instructions: Multi | null;
  stimulus: Stimulus;
  transcript: string | null;
  audio_url: string | null;
  image_url: string | null;
  play_count: number;
  items: PracticeItem[];
};

/** Correct answers, explanations and transcripts are revealed only from this attempt on (per student, per set). */
export const REVEAL_AFTER_ATTEMPTS = 3;

export type ItemFeedback = {
  correct: boolean;
  reason?: "empty" | "word_limit";
  given: string;
  /** null until the answers are revealed */
  correctAnswer: string | null;
  explanation: Multi | null;
};

export type PracticeResult = {
  score: number;
  max: number;
  feedback: Record<string, ItemFeedback>;
  transcript: string | null;
  /** Which attempt this was (1, 2, 3 …) */
  attempt: number;
  /** true once correct answers, explanations and the transcript are included */
  revealed: boolean;
};

export const TFNI_OPTIONS: OptionDef[] = [
  { key: "A", text: "True" },
  { key: "B", text: "False" },
  { key: "C", text: "No Information" },
];

export const PART_NAMES: Record<string, string> = {
  R1: "Reading Part 1 — Gap filling",
  R2: "Reading Part 2 — Matching texts",
  R3: "Reading Part 3 — Headings",
  R4: "Reading Part 4 — Multiple choice · True / False / No Information",
  R5: "Reading Part 5 — Summary completion · Multiple choice",
  L1: "Listening Part 1 — Choose the reply",
  L2: "Listening Part 2 — Note completion",
  L3: "Listening Part 3 — Matching speakers",
  L4: "Listening Part 4 — Map labelling",
  L5: "Listening Part 5 — Extracts · Multiple choice",
  L6: "Listening Part 6 — Lecture completion",
};
