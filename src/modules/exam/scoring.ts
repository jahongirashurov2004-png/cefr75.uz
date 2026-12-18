/**
 * Score conversion (Stage 1 spec, A7 and A9).
 * Conversion tables are lists of [raw, scaled] points in ascending order;
 * values between points are interpolated linearly. All results are ESTIMATES.
 */
export type ConversionPoints = ReadonlyArray<readonly [number, number]>;
export type EstimatedLevel = "below_B1" | "B1" | "B2" | "C1";

export function convertRaw(raw: number, points: ConversionPoints): number {
  if (points.length < 2) throw new Error("A conversion table needs at least two points");
  const [minRaw, minScaled] = points[0];
  const [maxRaw, maxScaled] = points[points.length - 1];
  if (raw <= minRaw) return minScaled;
  if (raw >= maxRaw) return maxScaled;
  for (let i = 1; i < points.length; i++) {
    const [r1, s1] = points[i];
    if (raw <= r1) {
      const [r0, s0] = points[i - 1];
      const scaled = s0 + ((raw - r0) * (s1 - s0)) / (r1 - r0);
      return Math.round(scaled * 10) / 10;
    }
  }
  return maxScaled;
}

/** Official level bands on the 0–75 scale (A7). */
export function levelFromAverage(average: number): EstimatedLevel {
  if (average >= 65) return "C1";
  if (average >= 51) return "B2";
  if (average >= 38) return "B1";
  return "below_B1";
}

export function averageScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return Math.round(avg * 10) / 10;
}

/** Version-1 tables, mirroring migration 20261218120400 (used in tests and as fallback). */
export const conversionV1 = {
  listening: [[0, 0], [10, 38], [18, 51], [28, 65], [35, 75]],
  reading: [[0, 0], [10, 38], [18, 51], [28, 65], [35, 75]],
  writing: [[0, 0], [8, 47], [12, 61], [16, 75]],
  speaking: [[0, 0], [10.5, 47], [15.75, 61], [21, 75]],
} as const satisfies Record<string, ConversionPoints>;
