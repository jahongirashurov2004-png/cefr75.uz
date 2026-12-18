import { describe, expect, it } from "vitest";
import { averageScore, conversionV1, convertRaw, levelFromAverage } from "./scoring";

describe("writing conversion matches the official UZBMB sample (spec A5)", () => {
  it("raw 8 → 47 (Sample 1, B1)", () => {
    expect(convertRaw(8, conversionV1.writing)).toBe(47);
    expect(levelFromAverage(47)).toBe("B1");
  });
  it("raw 12 → 61 (Sample 2, B2)", () => {
    expect(convertRaw(12, conversionV1.writing)).toBe(61);
    expect(levelFromAverage(61)).toBe("B2");
  });
  it("raw 0 → 0 and raw 16 → 75", () => {
    expect(convertRaw(0, conversionV1.writing)).toBe(0);
    expect(convertRaw(16, conversionV1.writing)).toBe(75);
  });
});

describe("listening/reading guide thresholds (spec A7)", () => {
  it("10 / 18 / 28 correct reach B1 / B2 / C1", () => {
    expect(levelFromAverage(convertRaw(10, conversionV1.reading))).toBe("B1");
    expect(levelFromAverage(convertRaw(18, conversionV1.reading))).toBe("B2");
    expect(levelFromAverage(convertRaw(28, conversionV1.reading))).toBe("C1");
    expect(levelFromAverage(convertRaw(9, conversionV1.reading))).toBe("below_B1");
  });
  it("is monotonic and capped at 75", () => {
    let prev = -1;
    for (let raw = 0; raw <= 40; raw++) {
      const s = convertRaw(raw, conversionV1.listening);
      expect(s).toBeGreaterThanOrEqual(prev);
      expect(s).toBeLessThanOrEqual(75);
      prev = s;
    }
  });
});

describe("level bands", () => {
  it("uses the official boundaries", () => {
    expect(levelFromAverage(37.9)).toBe("below_B1");
    expect(levelFromAverage(38)).toBe("B1");
    expect(levelFromAverage(50.9)).toBe("B1");
    expect(levelFromAverage(51)).toBe("B2");
    expect(levelFromAverage(64.9)).toBe("B2");
    expect(levelFromAverage(65)).toBe("C1");
  });
  it("averages four skills", () => {
    expect(averageScore([47, 61, 55, 60])).toBe(55.8);
  });
});
