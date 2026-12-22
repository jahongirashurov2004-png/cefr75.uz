import { describe, expect, it } from "vitest";
import { decodeChoice, encodeChoice, homeworkHref, parseRef } from "./kinds";

const U = "0b0c1d2e-3f40-4152-8637-48596a7b8c9d";

describe("homework kinds", () => {
  it("reads stored references and rejects bad ones", () => {
    expect(parseRef({ kind: "item_group", id: U })).toEqual({ kind: "item_group", id: U });
    expect(parseRef({ kind: "grammar_topic", id: U, slug: "past-simple" })).toEqual({ kind: "grammar_topic", id: U, slug: "past-simple" });
    expect(parseRef({ kind: "vocab_list", id: "education" })).toEqual({ kind: "vocab_list", id: "education" });
    expect(parseRef({ kind: "vocab_list", id: "../etc" })).toBeNull();
    expect(parseRef({ kind: "writing_set", id: "not-a-uuid" })).toBeNull();
    expect(parseRef({ kind: "exam_form", id: U })).toBeNull();
    expect(parseRef(null)).toBeNull();
  });
  it("round-trips the teacher's choice", () => {
    expect(decodeChoice(encodeChoice("speaking_set", U))).toEqual({ kind: "speaking_set", id: U });
    expect(decodeChoice(encodeChoice("vocab_list", "travel"))).toEqual({ kind: "vocab_list", id: "travel" });
    expect(decodeChoice("item_group")).toBeNull();
    expect(decodeChoice(`writing_set:${U}x`)).toBeNull();
  });
  it("sends the student to the right page", () => {
    expect(homeworkHref("uz", { kind: "item_group", id: U })).toBe(`/uz/practice/set/${U}`);
    expect(homeworkHref("ru", { kind: "grammar_topic", id: U, slug: "articles" })).toBe("/ru/grammar/articles");
    expect(homeworkHref("en", { kind: "vocab_list", id: "travel" })).toBe("/en/vocabulary/travel");
    expect(homeworkHref("uz", { kind: "writing_set", id: U })).toBe(`/uz/practice/writing#set-${U}`);
  });
});
