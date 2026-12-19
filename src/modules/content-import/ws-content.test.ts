import { describe, expect, it } from "vitest";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { validateSpeakingSet, validateWritingSet, type SpeakingSetFile, type WritingSetFile } from "./ws-validate";

const read = <T,>(dir: string) => readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => [f, JSON.parse(readFileSync(join(dir, f), "utf8")) as T] as const);

describe("Writing and Speaking practice content", () => {
  for (const [f, w] of read<WritingSetFile>("content/writing")) it(`${f} follows the official Writing format`, () => expect(validateWritingSet(w)).toEqual([]));
  for (const [f, s] of read<SpeakingSetFile>("content/speaking")) it(`${f} follows the official Speaking format and its pictures exist`, () => expect(validateSpeakingSet(s, (p) => existsSync(p))).toEqual([]));
});
