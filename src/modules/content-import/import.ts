import "server-only";
import { validateTopic } from "@/modules/grammar/validate";
import type { GrammarTopicFile } from "@/modules/grammar/validate";
import { validateSpeakingSet, validateWritingSet, type SpeakingSetFile, type WritingSetFile } from "./ws-validate";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveDoc, setStatus, stableId } from "@/modules/library/store";
import { validateVocabList, type VocabListFile } from "@/modules/library/types";
import { GRAMMAR_FILES, LISTENING_FILES, MOCKS_FILES, READING_FILES, SPEAKING_FILES, VOCAB_FILES, WRITING_FILES } from "./bundle";
import { importGroupFiles, importMocks } from "./groups-import";
import type { GroupFile, MockFile } from "./mock-validate";

export { stableId };

export type ImportReport = { topics: number; exercises: number; words: number; writingSets: number; speakingSets: number; readingSets: number; questions: number; mocks: number; skipped: string[] };

/** Loads (or updates) every bundled content file as published content. Re-running is safe. */
export async function importLearningContent(authorId: string): Promise<ImportReport> {
  const report: ImportReport = { topics: 0, exercises: 0, words: 0, writingSets: 0, speakingSets: 0, readingSets: 0, questions: 0, mocks: 0, skipped: [] };
  const opts = { status: "published" as const, authorId, fromFile: true };

  for (const t of GRAMMAR_FILES as unknown as GrammarTopicFile[]) {
    const problems = validateTopic(t);
    if (problems.length) {
      report.skipped.push(`${t.slug}: ${problems[0]}`);
      continue;
    }
    const r = await saveDoc("grammar", null, t, opts);
    if ("error" in r) report.skipped.push(`${t.slug}: ${r.error}`);
    else {
      report.topics++;
      report.exercises += t.practice.length + t.test.length;
    }
  }
  for (const v of VOCAB_FILES as unknown as VocabListFile[]) {
    const problems = validateVocabList(v);
    if (problems.length) {
      report.skipped.push(`${v.topic}: ${problems[0]}`);
      continue;
    }
    const r = await saveDoc("vocab", null, v, opts);
    if ("error" in r) report.skipped.push(`${v.topic}: ${r.error}`);
    else {
      await setStatus("vocab", v.topic, "published");
      report.words += v.words.length;
    }
  }
  for (const w of WRITING_FILES as unknown as WritingSetFile[]) {
    const problems = validateWritingSet(w);
    if (problems.length) {
      report.skipped.push(`${w.slug}: ${problems[0]}`);
      continue;
    }
    const r = await saveDoc("writing", null, w, opts);
    if ("error" in r) report.skipped.push(`${w.slug}: ${r.error}`);
    else report.writingSets++;
  }
  for (const s of SPEAKING_FILES as unknown as SpeakingSetFile[]) {
    const problems = validateSpeakingSet(s, () => true);
    if (problems.length) {
      report.skipped.push(`${s.slug}: ${problems[0]}`);
      continue;
    }
    const r = await saveDoc("speaking", null, s, opts);
    if ("error" in r) report.skipped.push(`${s.slug}: ${r.error}`);
    else report.speakingSets++;
  }
  // Reading sets, then the mocks made from them (writing/speaking sets above must exist first).
  const groupFiles = [...READING_FILES, ...LISTENING_FILES] as unknown as GroupFile[];
  const r = await importGroupFiles(groupFiles, authorId, report.skipped);
  report.readingSets = r.sets;
  report.questions = r.questions;
  report.mocks = await importMocks(MOCKS_FILES as unknown as MockFile[], groupFiles, authorId, report.skipped);
  await createAdminClient().from("audit_log").insert({ actor_id: authorId, action: "content.import", entity: "learning_content", details: report });
  return report;
}
