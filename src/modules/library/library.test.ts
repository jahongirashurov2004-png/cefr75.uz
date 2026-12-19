import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { blankDoc, parsePasted, validateDoc, validateVocabList, type LibraryKind } from "./types";

const files = (dir: string) => readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")));

describe("content library: one set of checks for files and the editor", () => {
  const kinds: [LibraryKind, string][] = [["grammar", "content/grammar"], ["vocab", "content/vocab"], ["writing", "content/writing"], ["speaking", "content/speaking"]];
  for (const [kind, dir] of kinds) {
    it(`every ${kind} file passes the editor's checks`, () => {
      for (const doc of files(dir)) expect(validateDoc(kind, doc, existsSync)).toEqual([]);
    });
  }
  it("a new, empty item is flagged until it is filled in (so it can't be published)", () => {
    for (const kind of ["writing", "speaking", "grammar", "vocab"] as const) expect(validateDoc(kind, blankDoc(kind, "new-item")).length).toBeGreaterThan(0);
  });
  it("uploaded pictures count as present", () => {
    const s = files("content/speaking")[0];
    s.tasks[1].images = ["asset:11111111-1111-4111-8111-111111111111", "asset:22222222-2222-4222-8222-222222222222"];
    s.tasks[2].images = ["asset:33333333-3333-4333-8333-333333333333"];
    expect(validateDoc("speaking", s, () => false)).toEqual([]);
  });
  it("word lists: duplicates and examples without the word are caught", () => {
    const w = { word: "commute", pos: "verb", ipa: "/kəˈmjuːt/", level: "B2", uz: "qatnamoq", ru: "ездить", def: "to travel to work", ex: "I commute by bus." };
    expect(validateVocabList({ topic: "work", title: { en: "Work", uz: "Ish", ru: "Работа" }, words: [w] })).toEqual([]);
    expect(validateVocabList({ topic: "work", words: [w, { ...w }] }).join()).toContain("twice");
    expect(validateVocabList({ topic: "work", words: [{ ...w, ex: "I take the bus." }] }).join()).toContain("example");
  });
  it("rows pasted from a spreadsheet become words", () => {
    const rows = parsePasted("curriculum\tnoun\t/kəˈrɪkjələm/\tb2\to‘quv dasturi\tучебная программа\tthe subjects taught\tCoding is part of the curriculum.\tschool curriculum; national curriculum\n\n");
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ word: "curriculum", level: "B2", uz: "o‘quv dasturi", col: ["school curriculum", "national curriculum"] });
  });
});
