import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { PracticeGroup } from "./types";

const MEDIA_BUCKET = "media";

export async function signedUrl(assetId: string | null): Promise<string | null> {
  if (!assetId) return null;
  const admin = createAdminClient();
  const { data: asset } = await admin.from("media_assets").select("bucket, path").eq("id", assetId).maybeSingle();
  if (!asset) return null;
  // Files shipped with the site (public/…) are served directly; everything else via a short-lived signed URL.
  if (asset.bucket === "public") return asset.path;
  const { data } = await admin.storage.from(asset.bucket ?? MEDIA_BUCKET).createSignedUrl(asset.path, 60 * 60 * 3);
  return data?.signedUrl ?? null;
}

/** Published (or own/admin-visible) set with its questions. NEVER includes answer keys. */
export async function getPracticeGroup(id: string): Promise<PracticeGroup | null> {
  const supabase = await createClient(); // RLS decides visibility
  const { data: g, error } = await supabase
    .from("item_groups")
    .select("id, skill, exam_part, level, title, instructions, stimulus, audio_asset_id, image_asset_id, play_count, purpose, items(id, number, task_type, stem, options, hint)")
    .eq("id", id)
    .maybeSingle();
  if (error) console.error("getPracticeGroup failed:", error.message);
  if (!g || (g.skill !== "reading" && g.skill !== "listening")) return null;
  if (g.purpose === "mock") return null; // reserved for mock exams (previewed in the studio instead)
  const items = [...(g.items ?? [])].sort((a, b) => a.number - b.number);
  const [audio_url, image_url] = await Promise.all([signedUrl(g.audio_asset_id), signedUrl(g.image_asset_id)]);
  return {
    id: g.id,
    skill: g.skill,
    exam_part: g.exam_part ?? "",
    level: g.level,
    title: g.title,
    instructions: g.instructions,
    stimulus: g.stimulus ?? {},
    transcript: null, // only revealed after submitting
    audio_url,
    image_url,
    play_count: g.play_count,
    items: items as PracticeGroup["items"],
  };
}

export async function listPracticeGroups(skill: "reading" | "listening") {
  const supabase = await createClient();
  // Name item columns explicitly: students may read only some columns of `items` (explanations are hidden),
  // so an aggregate like items(count) — which needs the whole row — is refused with "permission denied".
  const { data, error } = await supabase
    .from("item_groups")
    .select("id, exam_part, level, title, status, items(id)")
    .eq("skill", skill)
    .eq("status", "published")
    .eq("purpose", "practice") // sets reserved for mock exams are not listed for practice
    .order("exam_part")
    .order("created_at");
  if (error) console.error("listPracticeGroups failed:", error.message);
  return (data ?? []).map((g) => ({
    id: g.id,
    exam_part: g.exam_part ?? "",
    level: g.level,
    title: g.title,
    count: (g.items ?? []).length,
  }));
}

/** Best previous result per set, for the list page. */
export async function myBestScores(studentId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("exercise_attempts")
    .select("item_group_id, score, max_score")
    .eq("student_id", studentId)
    .not("completed_at", "is", null);
  const best: Record<string, { score: number; max: number }> = {};
  for (const a of data ?? []) {
    if (!a.item_group_id) continue;
    const cur = best[a.item_group_id];
    if (!cur || Number(a.score) > cur.score) best[a.item_group_id] = { score: Number(a.score), max: Number(a.max_score) };
  }
  return best;
}

/** Completed attempts by this student at one set (own rows only, via RLS). */
export async function myAttemptCount(studentId: string, groupId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("exercise_attempts")
    .select("id", { count: "exact", head: true })
    .eq("student_id", studentId)
    .eq("item_group_id", groupId)
    .not("completed_at", "is", null);
  return count ?? 0;
}
