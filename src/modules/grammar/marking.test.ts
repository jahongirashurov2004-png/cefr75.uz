import { describe, expect, it } from "vitest";
import { bareToken, markGrammar, normalize, percent, tokens } from "./marking";

describe("grammar marking", () => {
  it("ignores capitals, curly apostrophes, spaces and the final full stop", () => {
    expect(normalize("  I’ve   BEEN here . ")).toBe("i've been here");
    expect(markGrammar("gap", "Haven't Seen", ["haven’t seen"])).toBe(true);
    expect(markGrammar("gap", "have not seen", ["haven't seen", "have not seen"])).toBe(true);
    expect(markGrammar("gap", "didn't see", ["haven't seen"])).toBe(false);
    expect(markGrammar("gap", "", ["x"])).toBe(false);
  });
  it("choose and error: the exact option or word", () => {
    expect(markGrammar("choose", "has lived", ["has lived"])).toBe(true);
    expect(markGrammar("error", "goed", ["goed"])).toBe(true);
    expect(markGrammar("error", "went", ["goed"])).toBe(false);
  });
  it("word order: only the order of the words counts", () => {
    expect(markGrammar("order", "If I were you I would study more", ["If I were you, I would study more."])).toBe(true);
    expect(markGrammar("order", "I would study more if I were you", ["If I were you, I would study more."])).toBe(false);
  });
  it("splits sentences into tappable words", () => {
    expect(tokens("She don't like coffee.")).toEqual(["She", "don't", "like", "coffee."]);
    expect(bareToken("coffee.")).toBe("coffee");
    expect(bareToken("“Hello,")).toBe("Hello");
  });
  it("percent", () => {
    expect(percent([{ correct: true }, { correct: false }, { correct: true }])).toBe(67);
    expect(percent([])).toBe(0);
  });
});
