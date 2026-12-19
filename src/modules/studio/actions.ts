"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { hasLocale, type Locale } from "@/i18n/config";
import { PART_FORMATS } from "@/modules/practice/content-format";
import { blankSet, PARTS, type Part, type StudioSet } from "./templates";
import { validateSet, type Problem } from "./validate";
import { getStudioSet, isAdmin, isAuthor, studioAccess, STUDIO_BUCKET } from "./queries";

export type StudioResult = { ok: true; problems?: Problem[] } | { ok: false; error: string; problems?: Problem[] };

const text = z.string().max(20000);
const option = z.object({ key: z.string().min(1).max(4), text: z.string().max(2000) });
const multi = z.object({ uz: z.string().max(4000).optional(), ru: z.string().max(4000).optional(), en: z.string().max(4000).optional() });

const setSchema = z.object({
  exam_part: z.enum(PARTS),
  level: z.enum(["B1", "B2", "C1"]),
  title: z.string().max(200),
  instructions: z.object({ en: z.string().max(2000) }),
  stimulus: z.object({
    title: z.string().max(300).optional(),
    passage: text.optional(),
    paragraphs: z.array(z.object({ label: z.string().max(10), text })).max(12).optional(),
    texts: z.array(z.object({ number: z.number().int(), title: z.string().max(200).optional(), body: text })).max(12).optional(),
    options: z.array(option).max(12).optional(),
    optionsTitle: z.string().max(100).optional(),
    sections: z
      .array(z.object({ from: z.number().int(), to: z.number().int(), title: z.string().max(200).optional(), instructions: z.string().max(2000) }))
      .max(6)
      .optional(),
  }),
  transcript: text.nullable(),
  items: z
    .array(
      z.object({
        number: z.number().int(),
        task_type: z.enum(["choose_reply", "gap_fill_open", "matching_with_extras", "map_labelling", "mcq", "tfni"]),
        stem: z.string().max(2000).optional(),
        options: z.array(option).max(6).optional(),
        correct: z.string().max(4).optional(),
        accepted: z.array(z.string().max(100)).max(10).optional(),
        rule: z.string().max(60).optional(),
        explanation: multi.optional(),
        hint: multi.optional(),
      }),
    )
    .max(12),
});

const skillOf = (part: string) => (part.startsWith("L") ? "listening" : "reading");

async function author() {
  const profile = await getSessionProfile();
  if (!profile || profile.status !== "active" || !isAuthor(profile)) return null;
  return profile;
}

function revalidate() {
  revalidatePath("/[lang]/studio", "layout");
  revalidatePath("/[lang]/practice", "layout");
}

/** Writes the group fields, its questions (updated in place by number) and their keys. */
async function writeSet(id: string, set: StudioSet) {
  const admin = createAdminClient();
  const fmt = PART_FORMATS[set.exam_part];
  const shared = fmt.sharedOptions ?? 0;
  const { error: gErr } = await admin
    .from("item_groups")
    .update({
      level: set.level,
      title: set.title.trim(),
      instructions: { en: set.instructions.en.trim() },
      stimulus: set.stimulus,
      transcript: set.transcript,
      extra_options_count: shared ? shared - (fmt.last - fmt.first + 1) : 0,
    })
    .eq("id", id);
  if (gErr) throw new Error(gErr.message);

  const { data: existing } = await admin.from("items").select("id, number").eq("group_id", id);
  const idByNumber = new Map((existing ?? []).map((i) => [i.number, i.id]));

  for (const item of set.items) {
    const row = {
      group_id: id,
      number: item.number,
      task_type: item.task_type,
      level: set.level,
      stem: item.stem?.trim() || null,
      options: item.options ?? null,
      explanation: item.explanation ?? null,
      hint: item.hint && Object.values(item.hint).some((v) => v?.trim()) ? item.hint : null,
    };
    let itemId = idByNumber.get(item.number);
    if (itemId) {
      const { error } = await admin.from("items").update(row).eq("id", itemId);
      if (error) throw new Error(error.message);
    } else {
      const { data, error } = await admin.from("items").insert(row).select("id").single();
      if (error) throw new Error(error.message);
      itemId = data.id;
    }
    const accepted = (item.accepted ?? []).map((a) => a.trim()).filter(Boolean);
    const correct = item.correct?.trim() || null;
    const hasKey = item.task_type === "gap_fill_open" ? accepted.length > 0 : !!correct;
    if (hasKey) {
      const { error } = await admin.from("item_keys").upsert({
        item_id: itemId,
        correct_option: item.task_type === "gap_fill_open" ? null : correct,
        accepted_answers: item.task_type === "gap_fill_open" ? accepted : [],
        word_limit_rule: item.task_type === "gap_fill_open" ? (fmt.rule ?? null) : null,
      });
      if (error) throw new Error(error.message);
    } else {
      await admin.from("item_keys").delete().eq("item_id", itemId);
    }
  }
}

export async function createSet(lang: string, part: string) {
  const loc: Locale = hasLocale(lang) ? lang : "uz";
  const profile = await author();
  if (!profile || !PARTS.includes(part as Part)) redirect(`/${loc}/studio`);
  const set = blankSet(part as Part);
  // Insert with the user's own rights: the database itself checks they may create a draft.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("item_groups")
    .insert({
      skill: skillOf(part),
      exam_part: part,
      level: set.level,
      title: "",
      instructions: set.instructions,
      stimulus: set.stimulus,
      status: "draft",
      author_id: profile.id,
      play_count: skillOf(part) === "listening" ? 2 : 1,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("createSet failed:", error?.message);
    redirect(`/${loc}/studio?error=create`);
  }
  await writeSet(data.id, set);
  revalidate();
  redirect(`/${loc}/studio/${data.id}`);
}

export async function saveSet(id: string, input: unknown): Promise<StudioResult> {
  const profile = await author();
  if (!profile) return { ok: false, error: "forbidden" };
  const access = await studioAccess(profile, id);
  if (!access?.canEdit) return { ok: false, error: "forbidden" };
  const parsed = setSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const current = await getStudioSet(profile, id);
  if (!current || current.set.exam_part !== parsed.data.exam_part) return { ok: false, error: "invalid" };
  // Keep the official structure: question numbers and task types come from the stored set.
  const sameShape = parsed.data.items.map((i) => `${i.number}:${i.task_type}`).join() === current.set.items.map((i) => `${i.number}:${i.task_type}`).join();
  if (!sameShape) return { ok: false, error: "invalid" };
  try {
    await writeSet(id, parsed.data as StudioSet);
  } catch (e) {
    console.error("saveSet failed:", (e as Error).message);
    return { ok: false, error: "save" };
  }
  revalidate();
  const media = { audio: !!current.media.audio, image: !!current.media.image };
  return { ok: true, problems: validateSet(parsed.data, { media }) };
}

async function fullCheck(profile: NonNullable<Awaited<ReturnType<typeof author>>>, id: string) {
  const full = await getStudioSet(profile, id);
  if (!full) return null;
  const problems = validateSet(full.set, { media: { audio: !!full.media.audio, image: !!full.media.image } });
  return { full, problems };
}

export async function submitForReview(id: string): Promise<StudioResult> {
  const profile = await author();
  if (!profile) return { ok: false, error: "forbidden" };
  const access = await studioAccess(profile, id);
  if (!access?.canEdit || access.status !== "draft") return { ok: false, error: "forbidden" };
  const check = await fullCheck(profile, id);
  if (!check) return { ok: false, error: "forbidden" };
  if (check.problems.length) return { ok: false, error: "problems", problems: check.problems };
  const admin = createAdminClient();
  await admin.from("item_groups").update({ status: "in_review", submitted_at: new Date().toISOString(), review_note: null }).eq("id", id);
  revalidate();
  return { ok: true };
}

/** Admin only. Publishing re-runs every check, so a broken set never reaches students. */
export async function publishSet(id: string): Promise<StudioResult> {
  const profile = await author();
  if (!profile || !isAdmin(profile)) return { ok: false, error: "forbidden" };
  const check = await fullCheck(profile, id);
  if (!check) return { ok: false, error: "forbidden" };
  if (check.problems.length) return { ok: false, error: "problems", problems: check.problems };
  const admin = createAdminClient();
  await admin.from("item_groups").update({ status: "published", review_note: null }).eq("id", id);
  await admin.from("audit_log").insert({ actor_id: profile.id, action: "content.publish", entity: "item_groups", entity_id: id });
  revalidate();
  return { ok: true };
}

/** Admin only: send back to the author as a draft, with a note. */
export async function returnSet(id: string, note: string): Promise<StudioResult> {
  const profile = await author();
  if (!profile || !isAdmin(profile)) return { ok: false, error: "forbidden" };
  const admin = createAdminClient();
  await admin.from("item_groups").update({ status: "draft", review_note: note.trim().slice(0, 2000) || null }).eq("id", id);
  await admin.from("audit_log").insert({ actor_id: profile.id, action: "content.return", entity: "item_groups", entity_id: id });
  revalidate();
  return { ok: true };
}

/** Admin only: take a published set off the student pages (kept, can be published again). */
export async function archiveSet(id: string): Promise<StudioResult> {
  const profile = await author();
  if (!profile || !isAdmin(profile)) return { ok: false, error: "forbidden" };
  const admin = createAdminClient();
  await admin.from("item_groups").update({ status: "archived" }).eq("id", id);
  await admin.from("audit_log").insert({ actor_id: profile.id, action: "content.archive", entity: "item_groups", entity_id: id });
  revalidate();
  return { ok: true };
}

/** Author (draft / in review) or admin. Sets that students have already practised are archived instead. */
export async function deleteSet(lang: string, id: string) {
  const loc: Locale = hasLocale(lang) ? lang : "uz";
  const profile = await author();
  if (!profile) redirect(`/${loc}/studio`);
  const access = await studioAccess(profile, id);
  if (!access?.canEdit) redirect(`/${loc}/studio`);
  const admin = createAdminClient();
  const { count } = await admin.from("exercise_attempts").select("id", { count: "exact", head: true }).eq("item_group_id", id);
  if (count) await admin.from("item_groups").update({ status: "archived" }).eq("id", id);
  else await admin.from("item_groups").delete().eq("id", id);
  revalidate();
  redirect(`/${loc}/studio`);
}

const MEDIA_TYPES = {
  audio: { mimes: ["audio/mpeg", "audio/mp4", "audio/x-m4a", "audio/wav", "audio/x-wav"], max: 15 * 1024 * 1024 },
  image: { mimes: ["image/png", "image/jpeg", "image/webp"], max: 5 * 1024 * 1024 },
} as const;

/** Step 1 of an upload: a one-time signed URL; the browser sends the file straight to storage. */
export async function requestUpload(id: string, kind: "audio" | "image", mime: string, size: number) {
  const profile = await author();
  if (!profile) return { ok: false as const, error: "forbidden" };
  const access = await studioAccess(profile, id);
  const spec = MEDIA_TYPES[kind];
  if (!access?.canEdit || !spec) return { ok: false as const, error: "forbidden" };
  if (!(spec.mimes as readonly string[]).includes(mime)) return { ok: false as const, error: "type" };
  if (size > spec.max) return { ok: false as const, error: "size" };
  const ext = mime.includes("png") ? "png" : mime.includes("jpeg") ? "jpg" : mime.includes("webp") ? "webp" : mime.includes("wav") ? "wav" : mime.includes("mp4") || mime.includes("m4a") ? "m4a" : "mp3";
  const path = `${id}/${kind}-${Date.now()}.${ext}`;
  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(STUDIO_BUCKET).createSignedUploadUrl(path);
  if (error || !data) return { ok: false as const, error: "upload" };
  return { ok: true as const, path, token: data.token, signedUrl: data.signedUrl };
}

/** Step 2 of an upload: register the stored file and attach it to the set. */
export async function attachMedia(id: string, kind: "audio" | "image", path: string, mime: string) {
  const profile = await author();
  if (!profile) return { ok: false as const, error: "forbidden" };
  const access = await studioAccess(profile, id);
  if (!access?.canEdit || !path.startsWith(`${id}/${kind}-`)) return { ok: false as const, error: "forbidden" };
  const admin = createAdminClient();
  const folder = path.split("/")[0];
  const { data: listed } = await admin.storage.from(STUDIO_BUCKET).list(folder, { search: path.split("/")[1] });
  if (!listed?.length) return { ok: false as const, error: "upload" };
  const { data: asset, error } = await admin
    .from("media_assets")
    .insert({ bucket: STUDIO_BUCKET, path, mime_type: mime, uploaded_by: profile.id, source_label: "CEFR75.uz original practice material" })
    .select("id")
    .single();
  if (error || !asset) return { ok: false as const, error: "upload" };
  await admin.from("item_groups").update(kind === "audio" ? { audio_asset_id: asset.id } : { image_asset_id: asset.id }).eq("id", id);
  revalidate();
  return { ok: true as const };
}
