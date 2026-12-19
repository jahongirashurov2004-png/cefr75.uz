import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import type { ContentItem } from "@/modules/practice/content-format";
import type { Stimulus } from "@/modules/practice/types";
import type { StudioSet } from "./templates";

export const STUDIO_BUCKET = "content-media";
export type ContentStatus = "draft" | "in_review" | "published" | "archived";

export type StudioListRow = {
  id: string;
  exam_part: string;
  title: string | null;
  level: string | null;
  status: ContentStatus;
  updated_at: string;
  review_note: string | null;
  author_id: string | null;
  author_name: string | null;
};

export type MediaRef = { id: string; url: string | null; name: string };

export type StudioSetFull = {
  id: string;
  status: ContentStatus;
  review_note: string | null;
  author_id: string | null;
  canEdit: boolean;
  set: StudioSet;
  media: { audio: MediaRef | null; image: MediaRef | null };
};

export const isAdmin = (p: Profile) => p.role === "platform_admin";
export const isAuthor = (p: Profile) => ["teacher", "school_admin", "platform_admin"].includes(p.role);

/** Sets the user may see in the studio: own sets; admins see every Reading/Listening set. */
export async function listStudioSets(profile: Profile): Promise<StudioListRow[]> {
  const supabase = await createClient();
  let q = supabase
    .from("item_groups")
    .select("id, exam_part, title, level, status, updated_at, review_note, author_id")
    .in("skill", ["reading", "listening"])
    .order("updated_at", { ascending: false });
  if (!isAdmin(profile)) q = q.eq("author_id", profile.id);
  const { data, error } = await q;
  if (error) console.error("listStudioSets failed:", error.message);
  const rows = data ?? [];
  const authorIds = [...new Set(rows.map((r) => r.author_id).filter(Boolean))] as string[];
  const names: Record<string, string> = {};
  if (authorIds.length) {
    const admin = createAdminClient();
    const { data: people } = await admin.from("profiles").select("id, full_name").in("id", authorIds);
    for (const p of people ?? []) names[p.id] = p.full_name;
  }
  return rows.map((r) => ({ ...r, status: r.status as ContentStatus, author_name: r.author_id ? (names[r.author_id] ?? null) : null }));
}

/**
 * Permission gate for every studio read and write. The row must be visible to the user
 * (Row-Level Security) and the user must be its author or a platform admin.
 */
export async function studioAccess(profile: Profile, id: string) {
  if (!isAuthor(profile)) return null;
  const supabase = await createClient();
  const { data: g } = await supabase.from("item_groups").select("id, status, author_id").eq("id", id).maybeSingle();
  if (!g) return null;
  const own = g.author_id === profile.id;
  if (!own && !isAdmin(profile)) return null;
  const status = g.status as ContentStatus;
  const canEdit = isAdmin(profile) || (own && (status === "draft" || status === "in_review"));
  return { status, author_id: g.author_id as string | null, canEdit, own };
}

async function mediaRef(assetId: string | null): Promise<MediaRef | null> {
  if (!assetId) return null;
  const admin = createAdminClient();
  const { data: a } = await admin.from("media_assets").select("id, bucket, path").eq("id", assetId).maybeSingle();
  if (!a) return null;
  const name = a.path.split("/").pop() ?? a.path;
  if (a.bucket === "public") return { id: a.id, url: a.path, name };
  const { data } = await admin.storage.from(a.bucket).createSignedUrl(a.path, 60 * 60 * 3);
  return { id: a.id, url: data?.signedUrl ?? null, name };
}

/** Full set for the editor and preview, INCLUDING keys, explanations and transcript (authors and admins only). */
export async function getStudioSet(profile: Profile, id: string): Promise<StudioSetFull | null> {
  const access = await studioAccess(profile, id);
  if (!access) return null;
  const admin = createAdminClient();
  const { data: g } = await admin
    .from("item_groups")
    .select("id, exam_part, level, title, instructions, stimulus, transcript, status, review_note, author_id, audio_asset_id, image_asset_id")
    .eq("id", id)
    .single();
  const { data: items } = await admin
    .from("items")
    .select("id, number, task_type, stem, options, explanation, hint, item_keys(correct_option, accepted_answers, word_limit_rule)")
    .eq("group_id", id)
    .order("number");

  const set: StudioSet = {
    exam_part: g!.exam_part,
    level: (g!.level ?? "B1") as StudioSet["level"],
    title: g!.title ?? "",
    instructions: { en: (g!.instructions as { en?: string } | null)?.en ?? "" },
    stimulus: (g!.stimulus ?? {}) as Stimulus,
    transcript: g!.transcript,
    items: (items ?? []).map((i) => {
      const key = (Array.isArray(i.item_keys) ? i.item_keys[0] : i.item_keys) as
        | { correct_option: string | null; accepted_answers: string[]; word_limit_rule: string | null }
        | null;
      const item: ContentItem = {
        number: i.number,
        task_type: i.task_type,
        explanation: (i.explanation ?? { uz: "", ru: "", en: "" }) as ContentItem["explanation"],
        hint: (i.hint ?? undefined) as ContentItem["hint"],
      };
      if (i.stem !== null) item.stem = i.stem;
      if (i.options) item.options = i.options as ContentItem["options"];
      if (i.task_type === "gap_fill_open") {
        item.accepted = key?.accepted_answers?.length ? key.accepted_answers : [""];
        item.rule = key?.word_limit_rule ?? undefined;
      } else item.correct = key?.correct_option ?? "";
      return item;
    }),
  };

  return {
    id,
    status: g!.status as ContentStatus,
    review_note: g!.review_note,
    author_id: g!.author_id,
    canEdit: access.canEdit,
    set,
    media: { audio: await mediaRef(g!.audio_asset_id), image: await mediaRef(g!.image_asset_id) },
  };
}
