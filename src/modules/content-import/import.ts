import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GrammarTopicFile } from "@/modules/grammar/validate";
import { validateTopic } from "@/modules/grammar/validate";
import { GRAMMAR_FILES, VOCAB_FILES } from "./bundle";

/** Same stable ids as scripts/grammar-vocab-to-sql.mjs, so both routes update the same rows. */
export function stableId(name: string): string {
  const h = createHash("sha1").update("cefr75.uz/" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

type VocabFile = { topic: string; words: { word: string; pos: string; ipa: string; level: string; uz: string; ru: string; def: string; ex: string; col?: string[]; syn?: string[] }[] };

export type ImportReport = { topics: number; exercises: number; words: number; skipped: string[] };

/** Loads (or updates) every bundled grammar topic and word list. Re-running is safe. */
export async function importLearningContent(authorId: string): Promise<ImportReport> {
  const admin = createAdminClient();
  const report: ImportReport = { topics: 0, exercises: 0, words: 0, skipped: [] };

  for (const t of GRAMMAR_FILES as unknown as GrammarTopicFile[]) {
    const problems = validateTopic(t);
    if (problems.length) {
      report.skipped.push(`${t.slug}: ${problems[0]}`);
      continue;
    }
    const id = stableId(`grammar/${t.slug}`);
    const { error } = await admin.from("grammar_topics").upsert(
      { id, slug: t.slug, level: t.level, position: t.position, title: t.title, explanation: t.explanation, rules: t.rules, examples: t.examples, common_mistakes: t.mistakes, status: "published", author_id: authorId },
      { onConflict: "slug" },
    );
    if (error) {
      report.skipped.push(`${t.slug}: ${error.message}`);
      continue;
    }
    await admin.from("grammar_exercises").delete().eq("topic_id", id);
    const rows = (["practice", "test"] as const).flatMap((section) =>
      t[section].map((e, i) => ({ id: stableId(`grammar/${t.slug}/${section}/${i + 1}`), topic_id: id, section, position: i + 1, kind: e.kind, prompt: e.prompt, options: e.options ?? [], hint: e.hint ?? null, answers: e.answers, explanation: e.explanation })),
    );
    const { error: exErr } = await admin
      .from("grammar_exercises")
      .insert(rows.map((r) => ({ id: r.id, topic_id: r.topic_id, section: r.section, position: r.position, kind: r.kind, prompt: r.prompt, options: r.options, hint: r.hint })));
    const { error: keyErr } = exErr ? { error: exErr } : await admin.from("grammar_keys").insert(rows.map((r) => ({ exercise_id: r.id, answers: r.answers, explanation: r.explanation })));
    if (exErr || keyErr) {
      report.skipped.push(`${t.slug}: ${(exErr ?? keyErr)!.message}`);
      continue;
    }
    report.topics++;
    report.exercises += rows.length;
  }

  for (const v of VOCAB_FILES as unknown as VocabFile[]) {
    const rows = v.words.map((w) => ({
      id: stableId(`vocab/${v.topic}/${w.word.toLowerCase()}`),
      word: w.word,
      part_of_speech: w.pos,
      translation: { uz: w.uz, ru: w.ru },
      definition: w.def,
      example: w.ex,
      synonyms: w.syn ?? [],
      collocations: w.col ?? [],
      ipa: w.ipa,
      level: w.level,
      topic: v.topic,
      status: "published",
      author_id: authorId,
    }));
    const { error } = await admin.from("vocab_items").upsert(rows, { onConflict: "id" });
    if (error) report.skipped.push(`${v.topic}: ${error.message}`);
    else report.words += rows.length;
  }

  await admin.from("audit_log").insert({ actor_id: authorId, action: "content.import", entity: "learning_content", details: report });
  return report;
}
