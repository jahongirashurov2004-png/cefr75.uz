/**
 * Official part formats (Stage 1 spec, A3/A4; mirrors the multilevel_en blueprint).
 * Used to validate every content set before it is published.
 */
import type { TaskType } from "./marking";
import type { Stimulus } from "./types";

export type PartFormat = {
  first: number;
  last: number;
  types: { from: number; to: number; type: TaskType; options?: number }[];
  sharedOptions?: number;
  rule?: string;
  wordMustAppearInText?: boolean;
};

export const PART_FORMATS: Record<string, PartFormat> = {
  R1: { first: 1, last: 6, types: [{ from: 1, to: 6, type: "gap_fill_open" }], rule: "ONE WORD", wordMustAppearInText: true },
  R2: { first: 7, last: 14, types: [{ from: 7, to: 14, type: "matching_with_extras" }], sharedOptions: 10 },
  R3: { first: 15, last: 20, types: [{ from: 15, to: 20, type: "matching_with_extras" }], sharedOptions: 8 },
  R4: { first: 21, last: 29, types: [{ from: 21, to: 24, type: "mcq", options: 4 }, { from: 25, to: 29, type: "tfni" }] },
  R5: { first: 30, last: 35, types: [{ from: 30, to: 33, type: "gap_fill_open" }, { from: 34, to: 35, type: "mcq", options: 4 }], rule: "ONE WORD and/or A NUMBER" },
  L1: { first: 1, last: 8, types: [{ from: 1, to: 8, type: "choose_reply", options: 3 }] },
  L2: { first: 9, last: 14, types: [{ from: 9, to: 14, type: "gap_fill_open" }], rule: "ONE WORD and/or A NUMBER" },
  L3: { first: 15, last: 18, types: [{ from: 15, to: 18, type: "matching_with_extras" }], sharedOptions: 6 },
  L4: { first: 19, last: 23, types: [{ from: 19, to: 23, type: "map_labelling" }], sharedOptions: 8 },
  L5: { first: 24, last: 29, types: [{ from: 24, to: 29, type: "mcq", options: 3 }] },
  L6: { first: 30, last: 35, types: [{ from: 30, to: 35, type: "gap_fill_open" }], rule: "ONE WORD" },
};

export type ContentItem = {
  number: number;
  task_type: TaskType;
  stem?: string;
  options?: { key: string; text: string }[];
  correct?: string;
  accepted?: string[];
  rule?: string;
  explanation?: { en?: string; uz?: string; ru?: string };
  /** Practice only: where to look or listen, never the answer (shown under a wrong question on attempts 1–2). */
  hint?: { en?: string; uz?: string; ru?: string };
};

export type ContentGroup = {
  slug: string;
  exam_part: string;
  level: string;
  title: string;
  instructions: { en: string };
  stimulus: Stimulus;
  transcript?: string;
  items: ContentItem[];
};
