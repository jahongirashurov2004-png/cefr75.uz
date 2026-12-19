/**
 * One validator for every practice set — used by the automated content tests,
 * by the studio's Save (to show problems) and by Submit / Publish (to block broken sets).
 * Pure: no database, no React.
 */
import { markItem, normalizeAnswer } from "@/modules/practice/marking";
import { PART_FORMATS, type ContentGroup } from "@/modules/practice/content-format";

export type ProblemCode =
  | "unknownPart"
  | "titleMissing"
  | "passageMissing"
  | "textsCount"
  | "textEmpty"
  | "paragraphsCount"
  | "paragraphEmpty"
  | "numbers"
  | "taskType"
  | "stemMissing"
  | "optionCount"
  | "optionEmpty"
  | "sharedOptions"
  | "sharedOptionEmpty"
  | "noAnswer"
  | "answerNotAnOption"
  | "keySelfCheck"
  | "matchingReuse"
  | "explanationMissing"
  | "hintIncomplete"
  | "hintGivesAnswer"
  | "wordNotInText"
  | "audioMissing"
  | "imageMissing"
  | "transcriptMissing";

export type Problem = { code: ProblemCode; q?: number; detail?: string };

export type ValidateOptions = {
  /** Listening media and transcript are required before a set can be submitted or published. */
  media?: { audio: boolean; image: boolean };
};

const blank = (s: string | null | undefined) => !s || !s.trim();

/** How many short texts / paragraphs each part needs (official format). */
const TEXT_COUNTS: Record<string, number> = { R2: 8 };
const PARAGRAPH_COUNTS: Record<string, number> = { R3: 6 };
const PASSAGE_PARTS = new Set(["R1", "R4", "R5", "L2", "L6"]);
const STEM_TYPES = new Set(["mcq", "tfni", "matching_with_extras", "map_labelling"]);
const OPTION_TYPES = new Set(["mcq", "choose_reply"]);
const SHARED_TYPES = new Set(["matching_with_extras", "map_labelling"]);

export function validateSet(g: Pick<ContentGroup, "exam_part" | "title" | "stimulus" | "items"> & { transcript?: string | null }, opts: ValidateOptions = {}): Problem[] {
  const out: Problem[] = [];
  const fmt = PART_FORMATS[g.exam_part];
  if (!fmt) return [{ code: "unknownPart", detail: g.exam_part }];
  const s = g.stimulus ?? {};

  if (blank(g.title)) out.push({ code: "titleMissing" });
  if (PASSAGE_PARTS.has(g.exam_part) && blank(s.passage)) out.push({ code: "passageMissing" });

  const needTexts = TEXT_COUNTS[g.exam_part];
  if (needTexts) {
    if ((s.texts?.length ?? 0) !== needTexts) out.push({ code: "textsCount", detail: String(needTexts) });
    s.texts?.forEach((t) => blank(t.body) && out.push({ code: "textEmpty", q: t.number }));
  }
  const needParas = PARAGRAPH_COUNTS[g.exam_part];
  if (needParas) {
    if ((s.paragraphs?.length ?? 0) !== needParas) out.push({ code: "paragraphsCount", detail: String(needParas) });
    s.paragraphs?.forEach((p) => blank(p.text) && out.push({ code: "paragraphEmpty", detail: p.label }));
  }

  // Question numbers exactly as in the official part
  const nums = g.items.map((i) => i.number);
  const expected = Array.from({ length: fmt.last - fmt.first + 1 }, (_, k) => fmt.first + k);
  if (nums.join(",") !== expected.join(",")) out.push({ code: "numbers", detail: `${fmt.first}–${fmt.last}` });

  // Shared lettered options (statements, headings, places, map letters)
  if (fmt.sharedOptions) {
    if ((s.options?.length ?? 0) !== fmt.sharedOptions) out.push({ code: "sharedOptions", detail: String(fmt.sharedOptions) });
    s.options?.forEach((o) => blank(o.text) && out.push({ code: "sharedOptionEmpty", detail: o.key }));
  }
  const sharedKeys = new Set((s.options ?? []).map((o) => o.key));

  const passageText = normalizeAnswer(s.passage ?? "").replace(/\(\d+\)\s*_+/g, " ");

  for (const item of g.items) {
    const q = item.number;
    const t = fmt.types.find((x) => q >= x.from && q <= x.to);
    if (!t) continue;
    if (item.task_type !== t.type) out.push({ code: "taskType", q, detail: t.type });

    if (STEM_TYPES.has(item.task_type) && blank(item.stem)) out.push({ code: "stemMissing", q });

    if (OPTION_TYPES.has(item.task_type)) {
      if (t.options && (item.options?.length ?? 0) !== t.options) out.push({ code: "optionCount", q, detail: String(t.options) });
      if (item.options?.some((o) => blank(o.text))) out.push({ code: "optionEmpty", q });
    }

    // The key: an answer exists, is a real option, and the marking engine accepts it
    const isGap = item.task_type === "gap_fill_open";
    const answer = isGap ? item.accepted?.find((a) => !blank(a)) : item.correct;
    if (blank(answer)) {
      out.push({ code: "noAnswer", q });
    } else {
      if (OPTION_TYPES.has(item.task_type) && !item.options?.some((o) => o.key === answer)) out.push({ code: "answerNotAnOption", q });
      if (SHARED_TYPES.has(item.task_type) && !sharedKeys.has(answer!)) out.push({ code: "answerNotAnOption", q });
      const key = { correct_option: item.correct ?? null, accepted_answers: item.accepted ?? [], word_limit_rule: item.rule ?? fmt.rule ?? null };
      for (const a of isGap ? (item.accepted ?? []).filter((x) => !blank(x)) : [answer!]) {
        if (!markItem(item.task_type, a, key).correct) out.push({ code: "keySelfCheck", q, detail: a });
      }
      if (isGap && fmt.wordMustAppearInText) {
        const word = normalizeAnswer(answer!);
        if (!new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(passageText)) out.push({ code: "wordNotInText", q, detail: answer! });
      }
    }

    const missing = (["uz", "ru", "en"] as const).filter((l) => blank(item.explanation?.[l]));
    if (missing.length) out.push({ code: "explanationMissing", q, detail: missing.join(", ") });

    // Hints are optional, but a hint is in all three languages and never contains the answer.
    const hintLangs = (["uz", "ru", "en"] as const).filter((l) => !blank(item.hint?.[l]));
    if (hintLangs.length && hintLangs.length < 3) {
      out.push({ code: "hintIncomplete", q, detail: (["uz", "ru", "en"] as const).filter((l) => !hintLangs.includes(l)).join(", ") });
    }
    if (hintLangs.length) {
      const all = hintLangs.map((l) => item.hint![l]!.toLowerCase()).join(" \n ");
      const giveaways = isGap
        ? (item.accepted ?? []).filter((a) => !blank(a))
        : (() => {
            const opts = SHARED_TYPES.has(item.task_type) ? (g.stimulus as { options?: { key: string; text: string }[] }).options : item.options;
            const text = opts?.find((o) => o.key === item.correct)?.text?.trim();
            return text && text !== item.correct ? [text] : [];
          })();
      for (const a of giveaways) {
        const w = a.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        if (new RegExp(`(^|[^\\p{L}\\p{N}])${w}($|[^\\p{L}\\p{N}])`, "u").test(all)) out.push({ code: "hintGivesAnswer", q, detail: a });
      }
    }
  }

  // Each matching option at most once
  const matched = g.items.filter((i) => SHARED_TYPES.has(i.task_type) && !blank(i.correct)).map((i) => i.correct!);
  const seen = new Set<string>();
  for (const k of matched) {
    if (seen.has(k)) out.push({ code: "matchingReuse", detail: k });
    seen.add(k);
  }

  if (opts.media && g.exam_part.startsWith("L")) {
    if (!opts.media.audio) out.push({ code: "audioMissing" });
    if (g.exam_part === "L4" && !opts.media.image) out.push({ code: "imageMissing" });
    if (blank(g.transcript)) out.push({ code: "transcriptMissing" });
  }
  return out;
}
