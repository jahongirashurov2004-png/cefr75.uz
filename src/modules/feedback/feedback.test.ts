import { describe, expect, it } from "vitest";
import { cleanPage, parseFeedback } from "./validate";
import { generateCode, isCode, normalizeCode } from "@/modules/invites/validate";
import { LEGAL, POLICY_VERSION } from "@/modules/legal/content";

describe("feedback", () => {
  it("keeps only the path of the page, never the query string or another host", () => {
    expect(cleanPage("/uz/practice/reading/abc?token=secret#x")).toBe("/uz/practice/reading/abc");
    expect(cleanPage("https://evil.example/uz")).toBeNull();
    expect(cleanPage("javascript:alert(1)")).toBeNull();
    expect(cleanPage("/uz/<script>")).toBeNull();
    expect(cleanPage("/" + "a".repeat(400))).toHaveLength(300);
  });
  it("needs a known type and a message of 3–2000 characters", () => {
    expect(parseFeedback({ category: "content", message: "  R2 question 9 answer is wrong ", page: "/uz" })).toEqual({ ok: true, category: "content", message: "R2 question 9 answer is wrong", page: "/uz" });
    expect(parseFeedback({ category: "spam", message: "hello" })).toEqual({ ok: false, error: "category" });
    expect(parseFeedback({ category: "bug", message: "ok" })).toEqual({ ok: false, error: "message" });
    expect(parseFeedback({ category: "bug", message: "x".repeat(2001) })).toEqual({ ok: false, error: "message" });
  });
});

describe("invite codes", () => {
  it("accepts codes typed with spaces, dashes or small letters", () => {
    expect(normalizeCode(" beta-2026 x ")).toBe("BETA2026X");
    expect(isCode("BETA2026")).toBe(true);
    expect(isCode("AB12")).toBe(false);
    expect(isCode("BETA 2026")).toBe(false);
  });
  it("generates valid codes without look-alike letters", () => {
    const code = generateCode((n) => Uint8Array.from({ length: n }, (_, i) => i * 37));
    expect(isCode(code)).toBe(true);
    expect(code).toMatch(/^[^01IO]+$/);
  });
});

describe("legal pages", () => {
  it("exist in every language with the same sections", () => {
    for (const doc of [LEGAL.privacy, LEGAL.terms]) {
      const counts = (["uz", "ru", "en"] as const).map((l) => doc[l].sections.length);
      expect(new Set(counts).size).toBe(1);
      for (const l of ["uz", "ru", "en"] as const) expect(doc[l].sections.every((s) => s.p.length > 0)).toBe(true);
    }
  });
  it("show the same date as the stored consent version", () => {
    expect(POLICY_VERSION).toBe("2026-12-19");
    expect(LEGAL.privacy.en.updated).toContain("19 December 2026");
  });
});
