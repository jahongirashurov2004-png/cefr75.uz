import "server-only";
import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GrammarTopicFile } from "@/modules/grammar/validate";
import { validateTopic } from "@/modules/grammar/validate";
import { validateSpeakingSet, validateWritingSet, type SpeakingSetFile, type WritingSetFile } from "./ws-validate";
import { GRAMMAR_FILES, VOCAB_FILES, WRITING_FILES, SPEAKING_FILES } from "./bundle";

/** Same stable ids as scripts/grammar-vocab-to-sql.mjs, so both routes update the same rows. */
export function stableId(name: string): string {
  const h = createHash("sha1").update("cefr75.uz/" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

type VocabFile = { topic: string; words: { word: string; pos: string; ipa: string; level: string; uz: string; ru: string; def: string; ex: string; col?: string[]; syn?: string[] }[] };

export type ImportReport = { topics: number; exercises: number; words: number; writingSets: number; speakingSets: number; skipped: string[] };

/** Loads (or updates) every bundled grammar topic and word list. Re-running is safe. */
export async function importLearningContent(authorId: string): Promise<ImportReport> {
  const admin = createAdminClient();
  const report: ImportReport = { topics: 0, exercises: 0, words: 0, writingSets: 0, speakingSets: 0, skipped: [] };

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

  // Writing sets (text only). Tasks keep stable ids, so students' practice work stays linked.
  for (const w of WRITING_FILES as unknown as WritingSetFile[]) {
    const problems = validateWritingSet(w);
    if (problems.length) {
      report.skipped.push(`${w.slug}: ${problems[0]}`);
      continue;
    }
    const id = stableId(`writing/${w.slug}`);
    const { error } = await admin
      .from("writing_sets")
      .upsert({ id, title: w.title, context: w.context, input_text: w.input_text, action_points: w.action_points, discussion_question: w.discussion_question, level: w.level, status: "published", author_id: authorId }, { onConflict: "id" });
    const { error: tErr } = error
      ? { error }
      : await admin.from("writing_tasks").upsert(
          w.tasks.map((t) => ({ id: stableId(`writing/${w.slug}/${t.part}`), set_id: id, part: t.part, instructions: t.instructions, min_words: t.min_words, max_words: t.max_words, register: t.register, max_mark: t.max_mark })),
          { onConflict: "id" },
        );
    if (tErr) report.skipped.push(`${w.slug}: ${tErr.message}`);
    else report.writingSets++;
  }

  // Speaking sets: pictures are files in public/media; questions without audio are read by the device's voice.
  for (const s of SPEAKING_FILES as unknown as SpeakingSetFile[]) {
    const problems = validateSpeakingSet(s, () => true);
    if (problems.length) {
      report.skipped.push(`${s.slug}: ${problems[0]}`);
      continue;
    }
    const id = stableId(`speaking/${s.slug}`);
    const images = s.tasks.flatMap((t) => (t.images ?? []).map((f) => `${s.media_dir}${f}`));
    if (images.length) {
      await admin.from("media_assets").upsert(
        images.map((path) => ({ id: stableId(`media/${path}`), bucket: "public", path, mime_type: path.endsWith(".png") ? "image/png" : "image/jpeg", source_label: "CEFR75.uz original" })),
        { onConflict: "bucket,path", ignoreDuplicates: true },
      );
    }
    const { data: media } = images.length ? await admin.from("media_assets").select("id, path").eq("bucket", "public").in("path", images) : { data: [] };
    const mediaId = (f: string) => (media ?? []).find((m) => m.path === `${s.media_dir}${f}`)?.id;
    const { error } = await admin.from("speaking_sets").upsert({ id, title: s.title, topic: s.topic, status: "published", author_id: authorId }, { onConflict: "id" });
    const { error: tErr } = error
      ? { error }
      : await admin.from("speaking_tasks").upsert(
          s.tasks.map((t) => ({
            id: stableId(`speaking/${s.slug}/${t.part}`),
            set_id: id,
            part: t.part,
            questions: { items: t.questions.map((q) => ({ text: q.text, speak_seconds: q.speak_seconds ?? 30 })), ...(t.total_seconds ? { total_seconds: t.total_seconds } : {}) },
            image_asset_ids: (t.images ?? []).map(mediaId).filter(Boolean),
            for_against: t.for_against ?? null,
            prep_seconds: t.prep_seconds,
            max_mark: t.max_mark,
          })),
          { onConflict: "id" },
        );
    if (tErr) report.skipped.push(`${s.slug}: ${tErr.message}`);
    else report.speakingSets++;
  }

  await admin.from("audit_log").insert({ actor_id: authorId, action: "content.import", entity: "learning_content", details: report });
  return report;
}
