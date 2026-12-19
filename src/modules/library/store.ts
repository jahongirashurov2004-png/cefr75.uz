import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";
import type { GrammarTopicFile } from "@/modules/grammar/validate";
import type { SpeakingSetFile, WritingSetFile } from "@/modules/content-import/ws-validate";
import type { ContentStatus } from "@/modules/studio/queries";
import type { LibraryDoc, LibraryKind, VocabListFile } from "./types";

/** Stable ids from names (same as scripts/grammar-vocab-to-sql.mjs): files update the same rows every time. */
export function stableId(name: string): string {
  const h = createHash("sha1").update("cefr75.uz/" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

export const TABLE: Record<LibraryKind, string> = { writing: "writing_sets", speaking: "speaking_sets", grammar: "grammar_topics", vocab: "vocab_topics" };
export const KEY: Record<LibraryKind, string> = { writing: "id", speaking: "id", grammar: "id", vocab: "slug" };

// ------------------------------------------------------------------------------------------- load

export async function loadDoc<K extends LibraryKind>(kind: K, id: string): Promise<LibraryDoc[K] | null> {
  const admin = createAdminClient();
  if (kind === "writing") {
    const { data: s } = await admin.from("writing_sets").select("id, title, level, context, input_text, action_points, discussion_question, tasks:writing_tasks(part, instructions, min_words, max_words, register, max_mark)").eq("id", id).maybeSingle();
    if (!s) return null;
    const order = ["1.1", "1.2", "2"];
    const doc: WritingSetFile = {
      slug: s.id,
      title: s.title ?? "",
      level: s.level ?? "B2",
      context: s.context ?? "",
      input_text: s.input_text ?? "",
      action_points: s.action_points?.length ? s.action_points : ["", "", ""],
      discussion_question: s.discussion_question ?? "",
      tasks: [...(s.tasks ?? [])].sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part)).map((t) => ({ ...t, instructions: t.instructions ?? "", min_words: t.min_words ?? 0, max_words: t.max_words ?? 0, register: t.register ?? "", max_mark: Number(t.max_mark) })) as WritingSetFile["tasks"],
    };
    return doc as LibraryDoc[K];
  }
  if (kind === "speaking") {
    const { data: s } = await admin.from("speaking_sets").select("id, title, topic, tasks:speaking_tasks(part, questions, image_asset_ids, for_against, prep_seconds, max_mark)").eq("id", id).maybeSingle();
    if (!s) return null;
    const order = ["1.1", "1.2", "2", "3"];
    const doc: SpeakingSetFile = {
      slug: s.id,
      title: s.title ?? "",
      topic: s.topic ?? "",
      media_dir: "",
      tasks: [...(s.tasks ?? [])]
        .sort((a, b) => order.indexOf(a.part) - order.indexOf(b.part))
        .map((t) => {
          const q = (t.questions ?? {}) as { items?: { text: string; speak_seconds?: number; audio_asset_id?: string | null }[]; total_seconds?: number; intro_audio_asset_id?: string | null };
          return {
            part: t.part,
            max_mark: Number(t.max_mark),
            prep_seconds: t.prep_seconds ?? 0,
            ...(q.total_seconds ? { total_seconds: q.total_seconds } : {}),
            images: (t.image_asset_ids ?? []).map((x: string) => `asset:${x}`),
            questions: (q.items ?? []).map((x) => ({ text: x.text, ...(x.speak_seconds ? { speak_seconds: x.speak_seconds } : {}), ...(x.audio_asset_id ? { audio: `asset:${x.audio_asset_id}` } : {}) })),
            ...(q.intro_audio_asset_id ? { intro_audio: `asset:${q.intro_audio_asset_id}` } : {}),
            ...(t.for_against ? { for_against: t.for_against } : {}),
          };
        }) as SpeakingSetFile["tasks"],
    };
    return doc as LibraryDoc[K];
  }
  if (kind === "grammar") {
    const { data: t } = await admin.from("grammar_topics").select("id, slug, level, position, title, explanation, rules, examples, common_mistakes").eq("id", id).maybeSingle();
    if (!t) return null;
    const { data: ex } = await admin.from("grammar_exercises").select("id, section, position, kind, prompt, options, hint, key:grammar_keys(answers, explanation)").eq("topic_id", id).order("position");
    const conv = (section: "practice" | "test") =>
      (ex ?? [])
        .filter((e) => e.section === section)
        .map((e) => {
          const k = (Array.isArray(e.key) ? e.key[0] : e.key) as { answers: string[]; explanation: Record<string, string> | null } | null;
          return { kind: e.kind, prompt: e.prompt, ...(e.options?.length ? { options: e.options } : {}), ...(e.hint ? { hint: e.hint } : {}), answers: k?.answers ?? [""], explanation: { en: "", uz: "", ru: "", ...(k?.explanation ?? {}) } };
        });
    const doc: GrammarTopicFile = {
      slug: t.slug,
      level: t.level ?? "B1",
      position: t.position ?? 99,
      title: t.title ?? {},
      explanation: t.explanation ?? {},
      rules: t.rules ?? [],
      examples: t.examples ?? [],
      mistakes: t.common_mistakes ?? [],
      practice: conv("practice") as GrammarTopicFile["practice"],
      test: conv("test") as GrammarTopicFile["test"],
    };
    return doc as LibraryDoc[K];
  }
  const { data: v } = await admin.from("vocab_topics").select("slug, title").eq("slug", id).maybeSingle();
  if (!v) return null;
  const { data: words } = await admin.from("vocab_items").select("word, part_of_speech, ipa, level, translation, definition, example, collocations, synonyms").eq("topic", id).neq("status", "archived").order("level").order("word");
  const doc: VocabListFile = {
    topic: v.slug,
    title: v.title ?? {},
    words: (words ?? []).map((w) => ({
      word: w.word,
      pos: w.part_of_speech ?? "",
      ipa: w.ipa ?? "",
      level: w.level ?? "B1",
      uz: (w.translation as { uz?: string } | null)?.uz ?? "",
      ru: (w.translation as { ru?: string } | null)?.ru ?? "",
      def: w.definition ?? "",
      ex: w.example ?? "",
      col: w.collocations ?? [],
      syn: w.synonyms ?? [],
    })),
  };
  return doc as LibraryDoc[K];
}

// ------------------------------------------------------------------------------------------- save

type SaveOpts = { status?: ContentStatus; authorId?: string | null; fromFile?: boolean };
const assetId = (ref: string | undefined) => (ref?.startsWith("asset:") ? ref.slice(6) : null);

/** Writes a document; returns its id (slug for word lists). Existing task/word ids are kept. */
export async function saveDoc<K extends LibraryKind>(kind: K, id: string | null, doc: LibraryDoc[K], opts: SaveOpts = {}): Promise<{ id: string } | { error: string }> {
  const admin = createAdminClient();
  const meta = { ...(opts.status ? { status: opts.status } : {}), ...(opts.authorId !== undefined ? { author_id: opts.authorId } : {}) };

  if (kind === "writing") {
    const w = doc as WritingSetFile;
    const setId = id ?? stableId(`writing/${w.slug}`);
    const { error } = await admin.from("writing_sets").upsert({ id: setId, title: w.title, context: w.context, input_text: w.input_text, action_points: w.action_points, discussion_question: w.discussion_question, level: w.level, ...meta }, { onConflict: "id" });
    if (error) return { error: error.message };
    const { data: old } = await admin.from("writing_tasks").select("id, part").eq("set_id", setId);
    const rows = w.tasks.map((t) => ({ id: old?.find((o) => o.part === t.part)?.id ?? (opts.fromFile ? stableId(`writing/${w.slug}/${t.part}`) : randomUUID()), set_id: setId, part: t.part, instructions: t.instructions, min_words: t.min_words, max_words: t.max_words, register: t.register, max_mark: t.max_mark }));
    const { error: e2 } = await admin.from("writing_tasks").upsert(rows, { onConflict: "id" });
    return e2 ? { error: e2.message } : { id: setId };
  }

  if (kind === "speaking") {
    const s = doc as SpeakingSetFile;
    const setId = id ?? stableId(`speaking/${s.slug}`);
    // pictures from files (public/media/...) get a media row; uploaded pictures are already "asset:<id>"
    const files = s.tasks.flatMap((t) => (t.images ?? []).filter((f) => !f.startsWith("asset:")).map((f) => `${s.media_dir}${f}`));
    if (files.length) {
      await admin.from("media_assets").upsert(
        files.map((path) => ({ id: stableId(`media/${path}`), bucket: "public", path, mime_type: path.endsWith(".png") ? "image/png" : "image/jpeg", source_label: "CEFR75.uz original" })),
        { onConflict: "bucket,path", ignoreDuplicates: true },
      );
    }
    const { data: media } = files.length ? await admin.from("media_assets").select("id, path").eq("bucket", "public").in("path", files) : { data: [] };
    const imageId = (f: string) => assetId(f) ?? (media ?? []).find((m) => m.path === `${s.media_dir}${f}`)?.id ?? null;
    const { error } = await admin.from("speaking_sets").upsert({ id: setId, title: s.title, topic: s.topic || null, ...meta }, { onConflict: "id" });
    if (error) return { error: error.message };
    const { data: old } = await admin.from("speaking_tasks").select("id, part").eq("set_id", setId);
    const rows = s.tasks.map((t) => ({
      id: old?.find((o) => o.part === t.part)?.id ?? (opts.fromFile ? stableId(`speaking/${s.slug}/${t.part}`) : randomUUID()),
      set_id: setId,
      part: t.part,
      questions: {
        items: t.questions.map((q) => ({ text: q.text, speak_seconds: q.speak_seconds ?? 30, ...(assetId(q.audio) ? { audio_asset_id: assetId(q.audio) } : {}) })),
        ...(t.total_seconds ? { total_seconds: t.total_seconds } : {}),
        ...(assetId(t.intro_audio) ? { intro_audio_asset_id: assetId(t.intro_audio) } : {}),
      },
      image_asset_ids: (t.images ?? []).map(imageId).filter(Boolean),
      for_against: t.for_against ?? null,
      prep_seconds: t.prep_seconds,
      max_mark: t.max_mark,
    }));
    const { error: e2 } = await admin.from("speaking_tasks").upsert(rows, { onConflict: "id" });
    return e2 ? { error: e2.message } : { id: setId };
  }

  if (kind === "grammar") {
    const t = doc as GrammarTopicFile;
    const topicId = id ?? stableId(`grammar/${t.slug}`);
    const row = { id: topicId, slug: t.slug, level: t.level, position: t.position, title: t.title, explanation: t.explanation, rules: t.rules, examples: t.examples, common_mistakes: t.mistakes, ...meta };
    const { error } = id ? await admin.from("grammar_topics").upsert(row, { onConflict: "id" }) : await admin.from("grammar_topics").upsert(row, { onConflict: "slug" });
    if (error) return { error: error.message.includes("slug") ? "slug-taken" : error.message };
    const { data: saved } = await admin.from("grammar_topics").select("id").eq("slug", t.slug).single();
    const realId = saved?.id ?? topicId;
    await admin.from("grammar_exercises").delete().eq("topic_id", realId);
    const ex = (["practice", "test"] as const).flatMap((section) =>
      t[section].map((e, i) => ({ id: stableId(`grammar/${t.slug}/${section}/${i + 1}`), section, position: i + 1, e })),
    );
    if (ex.length) {
      const { error: e1 } = await admin.from("grammar_exercises").insert(ex.map(({ id: eid, section, position, e }) => ({ id: eid, topic_id: realId, section, position, kind: e.kind, prompt: e.prompt, options: e.options ?? [], hint: e.hint ?? null })));
      if (e1) return { error: e1.message };
      const { error: e2 } = await admin.from("grammar_keys").insert(ex.map(({ id: eid, e }) => ({ exercise_id: eid, answers: e.answers, explanation: e.explanation })));
      if (e2) return { error: e2.message };
    }
    return { id: realId };
  }

  // word list: the list row, then its words; words removed from the list are archived (review history kept)
  const v = doc as VocabListFile;
  const slug = id ?? v.topic;
  const { error } = await admin.from("vocab_topics").upsert({ slug, title: v.title ?? {}, ...meta }, { onConflict: "slug" });
  if (error) return { error: error.message };
  const { data: list } = await admin.from("vocab_topics").select("status, author_id").eq("slug", slug).single();
  const { data: old } = await admin.from("vocab_items").select("id, word").eq("topic", slug);
  const byWord = new Map((old ?? []).map((o) => [o.word.toLowerCase(), o.id]));
  const rows = v.words.map((w) => ({
    id: byWord.get(w.word.toLowerCase()) ?? stableId(`vocab/${slug}/${w.word.toLowerCase()}`),
    word: w.word.trim(),
    part_of_speech: w.pos,
    translation: { uz: w.uz, ru: w.ru },
    definition: w.def,
    example: w.ex,
    synonyms: w.syn ?? [],
    collocations: w.col ?? [],
    ipa: w.ipa,
    level: w.level,
    topic: slug,
    status: list?.status ?? "draft",
    author_id: list?.author_id ?? null,
  }));
  if (rows.length) {
    const { error: e2 } = await admin.from("vocab_items").upsert(rows, { onConflict: "id" });
    if (e2) return { error: e2.message };
  }
  const keep = new Set(rows.map((r) => r.id));
  const gone = (old ?? []).filter((o) => !keep.has(o.id)).map((o) => o.id);
  if (gone.length) await admin.from("vocab_items").update({ status: "archived" }).in("id", gone);
  return { id: slug };
}

/** Change the review status; words of a word list follow their list. */
export async function setStatus(kind: LibraryKind, id: string, status: ContentStatus, reviewNote: string | null = null) {
  const admin = createAdminClient();
  await admin.from(TABLE[kind]).update({ status, review_note: reviewNote }).eq(KEY[kind], id);
  if (kind === "vocab") {
    const { data: list } = await admin.from("vocab_topics").select("slug").eq("slug", id).single();
    if (list) await admin.from("vocab_items").update({ status }).eq("topic", id).neq("status", "archived");
  }
}
