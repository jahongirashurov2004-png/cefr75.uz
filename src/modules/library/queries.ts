import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";
import { isAdmin, isAuthor, STUDIO_BUCKET, type ContentStatus } from "@/modules/studio/queries";
import { KEY, loadDoc, TABLE } from "./store";
import { validateDoc, type LibraryDoc, type LibraryKind } from "./types";

export type LibraryRow = { id: string; title: string; status: ContentStatus; updated_at: string; review_note: string | null; author_name: string | null; detail: string };

const titleOf = (kind: LibraryKind, r: Record<string, unknown>) => {
  const t = r.title as string | Record<string, string> | null;
  if (typeof t === "string") return t;
  return t?.en || t?.uz || t?.ru || (r.slug as string) || "—";
};

/** Items in the studio: authors see their own, the platform admin sees all. */
export async function listLibrary(profile: Profile, kind: LibraryKind): Promise<LibraryRow[]> {
  if (!isAuthor(profile)) return [];
  const admin = createAdminClient();
  const cols = { writing: "id, title, level, status, updated_at, review_note, author_id", speaking: "id, title, topic, status, updated_at, review_note, author_id", grammar: "id, slug, title, level, status, updated_at, review_note, author_id", vocab: "slug, title, status, updated_at, review_note, author_id" }[kind];
  let q = admin.from(TABLE[kind]).select(cols).order("updated_at", { ascending: false }).limit(500);
  if (!isAdmin(profile)) q = q.eq("author_id", profile.id);
  const { data } = await q;
  const rows = (data ?? []) as unknown as Record<string, unknown>[];
  const ids = [...new Set(rows.map((r) => r.author_id).filter(Boolean))] as string[];
  const { data: people } = ids.length ? await admin.from("profiles").select("id, full_name").in("id", ids) : { data: [] };
  let counts: Record<string, number> = {};
  if (kind === "vocab") {
    const { data: w } = await admin.from("vocab_items").select("topic").neq("status", "archived");
    counts = (w ?? []).reduce((m: Record<string, number>, x) => ((m[x.topic ?? ""] = (m[x.topic ?? ""] ?? 0) + 1), m), {});
  }
  return rows.map((r) => ({
    id: String(r[KEY[kind]]),
    title: titleOf(kind, r),
    status: r.status as ContentStatus,
    updated_at: r.updated_at as string,
    review_note: (r.review_note as string | null) ?? null,
    author_name: (people ?? []).find((p) => p.id === r.author_id)?.full_name ?? null,
    detail: kind === "vocab" ? String(counts[String(r.slug)] ?? 0) : String(r.level ?? r.topic ?? r.slug ?? ""),
  }));
}

/** Gate for every read and write: author of the item (edits while draft or in review) or the platform admin. */
export async function libraryAccess(profile: Profile, kind: LibraryKind, id: string) {
  if (!isAuthor(profile) || profile.status !== "active") return null;
  const { data } = await createAdminClient().from(TABLE[kind]).select("status, author_id").eq(KEY[kind], id).maybeSingle();
  if (!data) return null;
  const own = data.author_id === profile.id;
  if (!own && !isAdmin(profile)) return null;
  const status = data.status as ContentStatus;
  return { status, own, canEdit: isAdmin(profile) || (own && (status === "draft" || status === "in_review")) };
}

/** Picture and audio previews for uploaded media ("asset:<id>"). */
export async function assetUrls(refs: string[]): Promise<Record<string, string>> {
  const ids = [...new Set(refs.filter((r) => r?.startsWith("asset:")).map((r) => r.slice(6)))];
  if (!ids.length) return {};
  const admin = createAdminClient();
  const { data } = await admin.from("media_assets").select("id, bucket, path").in("id", ids);
  const out: Record<string, string> = {};
  for (const a of data ?? []) {
    if (a.bucket === "public") out[`asset:${a.id}`] = a.path;
    else {
      const { data: s } = await admin.storage.from(a.bucket).createSignedUrl(a.path, 60 * 60 * 3);
      if (s?.signedUrl) out[`asset:${a.id}`] = s.signedUrl;
    }
  }
  return out;
}

export async function getLibraryItem<K extends LibraryKind>(profile: Profile, kind: K, id: string) {
  const access = await libraryAccess(profile, kind, id);
  if (!access) return null;
  const doc = (await loadDoc(kind, id)) as LibraryDoc[K] | null;
  if (!doc) return null;
  const { data } = await createAdminClient().from(TABLE[kind as LibraryKind]).select("review_note").eq(KEY[kind as LibraryKind] as string, id).single();
  const refs =
    kind === "speaking"
      ? (doc as LibraryDoc["speaking"]).tasks.flatMap((t) => [...(t.images ?? []), t.intro_audio ?? "", ...t.questions.map((q) => q.audio ?? "")])
      : [];
  return { doc, ...access, review_note: (data?.review_note as string | null) ?? null, problems: validateDoc(kind, doc), urls: await assetUrls(refs) };
}

/** Has any student used it? Then it is archived instead of deleted. */
export async function isInUse(kind: LibraryKind, id: string): Promise<boolean> {
  const admin = createAdminClient();
  const has = async (table: string, col: string, val: string) => ((await admin.from(table).select("id", { count: "exact", head: true }).eq(col, val)).count ?? 0) > 0;
  if (kind === "writing") return has("practice_submissions", "writing_set_id", id);
  if (kind === "speaking") return has("practice_submissions", "speaking_set_id", id);
  if (kind === "grammar") return has("progress_events", "ref_id", id);
  const { data: words } = await admin.from("vocab_items").select("id").eq("topic", id);
  if (!words?.length) return false;
  return ((await admin.from("vocab_reviews").select("vocab_item_id", { count: "exact", head: true }).in("vocab_item_id", words.map((w) => w.id))).count ?? 0) > 0;
}

export { STUDIO_BUCKET };
