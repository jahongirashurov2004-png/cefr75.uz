#!/usr/bin/env node
/**
 * Converts content/grammar/*.json and content/vocab/*.json into idempotent SQL.
 * Usage: node scripts/grammar-vocab-to-sql.mjs grammar|vocab <file.json> [author_uuid]
 * Stable UUIDs: re-running updates topics and words in place (students' review history is kept);
 * a topic's exercises are replaced.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [kind, file, author = null] = process.argv.slice(2);
const uuid = (name) => {
  const h = createHash("sha1").update("cefr75.uz/" + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => (v === null || v === undefined ? "null" : `${q(JSON.stringify(v))}::jsonb`);
const arr = (a) => `array[${(a ?? []).map(q).join(",")}]::text[]`;
const d = JSON.parse(readFileSync(file, "utf8"));
const out = [];

if (kind === "grammar") {
  const id = uuid(`grammar/${d.slug}`);
  out.push(
    `insert into public.grammar_topics (id, slug, level, position, title, explanation, rules, examples, common_mistakes, status, author_id)
values (${q(id)}, ${q(d.slug)}, ${q(d.level)}, ${d.position}, ${j(d.title)}, ${j(d.explanation)}, ${j(d.rules)}, ${j(d.examples)}, ${j(d.mistakes)}, 'published', ${q(author)})
on conflict (slug) do update set level = excluded.level, position = excluded.position, title = excluded.title, explanation = excluded.explanation,
  rules = excluded.rules, examples = excluded.examples, common_mistakes = excluded.common_mistakes, status = 'published';`,
    `delete from public.grammar_exercises where topic_id = ${q(id)};`,
  );
  for (const section of ["practice", "test"]) {
    d[section].forEach((e, i) => {
      const eid = uuid(`grammar/${d.slug}/${section}/${i + 1}`);
      out.push(
        `insert into public.grammar_exercises (id, topic_id, section, position, kind, prompt, options, hint) values (${q(eid)}, ${q(id)}, '${section}', ${i + 1}, ${q(e.kind)}, ${q(e.prompt)}, ${arr(e.options)}, ${q(e.hint)});`,
        `insert into public.grammar_keys (exercise_id, answers, explanation) values (${q(eid)}, ${arr(e.answers)}, ${j(e.explanation)});`,
      );
    });
  }
} else if (kind === "vocab") {
  const rows = d.words.map(
    (w) =>
      `(${q(uuid(`vocab/${d.topic}/${w.word.toLowerCase()}`))}, ${q(w.word)}, ${q(w.pos)}, ${j({ uz: w.uz, ru: w.ru })}, ${q(w.def)}, ${q(w.ex)}, ${arr(w.syn)}, ${arr(w.col)}, ${q(w.ipa)}, ${q(w.level)}, ${q(d.topic)}, 'published', ${q(author)})`,
  );
  out.push(
    `insert into public.vocab_items (id, word, part_of_speech, translation, definition, example, synonyms, collocations, ipa, level, topic, status, author_id) values
${rows.join(",\n")}
on conflict (id) do update set word = excluded.word, part_of_speech = excluded.part_of_speech, translation = excluded.translation, definition = excluded.definition,
  example = excluded.example, synonyms = excluded.synonyms, collocations = excluded.collocations, ipa = excluded.ipa, level = excluded.level, topic = excluded.topic, status = 'published';`,
  );
} else {
  console.error("usage: grammar-vocab-to-sql.mjs grammar|vocab <file.json> [author_uuid]");
  process.exit(1);
}
console.log(out.join("\n"));
