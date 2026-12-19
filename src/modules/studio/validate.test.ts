import { describe, expect, it } from "vitest";
import { validateSet } from "./validate";
import { PARTS, blankSet } from "./templates";
import { PART_FORMATS } from "@/modules/practice/content-format";

const codes = (p: { code: string }[]) => p.map((x) => x.code);

describe("templates", () => {
  it.each(PARTS)("%s template has the official numbers, task types and option counts", (part) => {
    const set = blankSet(part);
    const fmt = PART_FORMATS[part];
    expect(set.items.map((i) => i.number)).toEqual(Array.from({ length: fmt.last - fmt.first + 1 }, (_, k) => fmt.first + k));
    const problems = codes(validateSet(set));
    expect(problems).not.toContain("numbers");
    expect(problems).not.toContain("taskType");
    expect(problems).not.toContain("optionCount");
    expect(problems).not.toContain("sharedOptions");
    // …but an empty template is not publishable
    expect(problems).toContain("noAnswer");
    expect(problems).toContain("explanationMissing");
  });
});

function filledR1() {
  const s = blankSet("R1");
  s.title = "Sleep";
  s.stimulus.title = "Sleep";
  s.stimulus.passage = "The brain needs sleep. Your (1) ______ sorts information at night.";
  s.items = s.items.map((i, k) => ({ ...i, accepted: [k === 0 ? "brain" : "sleep"], explanation: { uz: "u", ru: "r", en: "e" } }));
  return s;
}

describe("validateSet", () => {
  it("accepts a complete R1 set", () => expect(validateSet(filledR1())).toEqual([]));

  it("R1: the answer word must appear elsewhere in the text", () => {
    const s = filledR1();
    s.items[0].accepted = ["memory"];
    expect(validateSet(s)).toContainEqual({ code: "wordNotInText", q: 1, detail: "memory" });
  });

  it("rejects an answer that breaks the word limit", () => {
    const s = filledR1();
    s.items[1].accepted = ["sleep", "good sleep"];
    expect(validateSet(s)).toContainEqual({ code: "keySelfCheck", q: 2, detail: "good sleep" });
  });

  it("lists missing explanation languages", () => {
    const s = filledR1();
    s.items[2].explanation = { en: "e" };
    expect(validateSet(s)).toContainEqual({ code: "explanationMissing", q: 3, detail: "uz, ru" });
  });

  it("matching: an option used twice and an answer that is not an option", () => {
    const s = blankSet("L3");
    s.title = "Places";
    s.stimulus.options = s.stimulus.options!.map((o) => ({ ...o, text: `place ${o.key}` }));
    s.items = s.items.map((i) => ({ ...i, correct: "A", explanation: { uz: "u", ru: "r", en: "e" } }));
    s.items[3].correct = "Z";
    const p = validateSet(s);
    expect(p).toContainEqual({ code: "matchingReuse", detail: "A" });
    expect(p).toContainEqual({ code: "answerNotAnOption", q: 18 });
  });

  it("listening needs audio, transcript and (Part 4) a map before publishing", () => {
    const s = blankSet("L4");
    const p = codes(validateSet(s, { media: { audio: false, image: false } }));
    expect(p).toEqual(expect.arrayContaining(["audioMissing", "imageMissing", "transcriptMissing"]));
    expect(codes(validateSet(blankSet("R1"), { media: { audio: false, image: false } }))).not.toContain("audioMissing");
  });
});
