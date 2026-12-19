#!/usr/bin/env node
/**
 * Converts content/*.json into idempotent SQL (stable UUIDs from slugs).
 * Usage: node scripts/content-to-sql.mjs content/reading/r1-r5-set-01.json <author_uuid> [status]
 * Re-running updates the same sets (questions are replaced) instead of creating duplicates.
 */
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

const [file, author, status = "published"] = process.argv.slice(2);
if (!file || !author) {
  console.error("usage: content-to-sql.mjs <file.json> <author_uuid> [status]");
  process.exit(1);
}
const NS = "cefr75.uz/content/";
const uuid = (name) => {
  const h = createHash("sha1").update(NS + name).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const q = (v) => (v === null || v === undefined ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const j = (v) => (v === null || v === undefined ? "null" : `${q(JSON.stringify(v))}::jsonb`);
const arr = (a) => `array[${(a ?? []).map(q).join(",")}]::text[]`;

const { groups, media_dir: mediaDir } = JSON.parse(readFileSync(file, "utf8"));
const out = ["begin;"];

/** Readable transcript from [voice, text] lines: narrator lines become headings, speakers become A/B. */
function transcriptOf(lines) {
  if (!Array.isArray(lines)) return null;
  const segments = [{ heading: null, lines: [] }];
  for (const [voice, text] of lines) {
    if (voice === "NAR") segments.push({ heading: text.replace(/\.$/, ""), lines: [] });
    else segments.at(-1).lines.push([voice, text]);
  }
  return segments
    .filter((s) => s.heading || s.lines.length)
    .map((s) => {
      const speakers = [...new Set(s.lines.map(([v]) => v))];
      const body = s.lines.map(([v, t]) => (speakers.length > 1 ? `${"ABCD"[speakers.indexOf(v)]}: ${t}` : t));
      return [s.heading ? `[${s.heading}]` : null, ...body].filter(Boolean).join("\n");
    })
    .join("\n\n");
}

/** media_assets row for a file served from /public (bucket 'public'). Returns its id or null. */
function mediaAsset(name, mime) {
  if (!name || !mediaDir) return null;
  const path = `${mediaDir}/${name}`;
  const id = uuid(`media:public:${path}`);
  out.push(`insert into public.media_assets (id, bucket, path, mime_type, licence, source_label, uploaded_by)
values (${q(id)}, 'public', ${q(path)}, ${q(mime)}, 'CEFR75.uz original', 'CEFR75.uz original practice material', ${q(author)})
on conflict (id) do update set path = excluded.path, mime_type = excluded.mime_type;`);
  return id;
}

for (const g of groups) {
  const gid = uuid(g.slug);
  const audioId = Array.isArray(g.audio) ? mediaAsset(`${g.exam_part}.mp3`, "audio/mpeg") : null;
  const imageId = mediaAsset(g.image, "image/png");
  const transcript = g.transcript ?? transcriptOf(g.audio);
  const skill = g.exam_part.startsWith("R") ? "reading" : "listening";
  const extras = g.stimulus?.options ? g.stimulus.options.length - g.items.length : 0;
  out.push(`insert into public.item_groups (id, skill, exam_part, level, title, instructions, stimulus, transcript, audio_asset_id, image_asset_id, play_count, extra_options_count, status, author_id)
values (${q(gid)}, '${skill}', ${q(g.exam_part)}, ${q(g.level)}, ${q(g.title)}, ${j(g.instructions)}, ${j(g.stimulus)}, ${q(transcript)}, ${q(audioId)}, ${q(imageId)}, ${skill === "listening" ? 2 : 1}, ${Math.max(0, extras)}, ${q(status)}, ${q(author)})
on conflict (id) do update set exam_part = excluded.exam_part, level = excluded.level, title = excluded.title,
  instructions = excluded.instructions, stimulus = excluded.stimulus, transcript = excluded.transcript,
  audio_asset_id = excluded.audio_asset_id, image_asset_id = excluded.image_asset_id,
  extra_options_count = excluded.extra_options_count, status = excluded.status;`);
  out.push(`delete from public.items where group_id = ${q(gid)};`);
  for (const it of g.items) {
    const iid = uuid(`${g.slug}#${it.number}`);
    out.push(`insert into public.items (id, group_id, number, task_type, level, stem, options, explanation, hint)
values (${q(iid)}, ${q(gid)}, ${it.number}, '${it.task_type}', ${q(g.level)}, ${q(it.stem)}, ${j(it.options)}, ${j(it.explanation)}, ${j(it.hint)});`);
    out.push(`insert into public.item_keys (item_id, correct_option, accepted_answers, word_limit_rule)
values (${q(iid)}, ${q(it.correct)}, ${arr(it.accepted)}, ${q(it.rule)});`);
  }
}
out.push("commit;");
console.log(out.join("\n"));
