"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale, type Locale } from "@/i18n/config";
import { isAdmin, isAuthor, STUDIO_BUCKET } from "@/modules/studio/queries";
import { mockSetIds } from "@/modules/wsp/queries";
import { isInUse, libraryAccess } from "./queries";
import { KEY, loadDoc, saveDoc, setStatus, TABLE } from "./store";
import { blankDoc, isLibraryKind, validateDoc, type LibraryDoc, type LibraryKind } from "./types";

const loc = (lang: string): Locale => (hasLocale(lang) ? lang : defaultLocale);
export type LibraryResult = { ok: true; problems: string[] } | { ok: false; error: string; problems?: string[] };

async function author() {
  const p = await getSessionProfile();
  return p && p.status === "active" && isAuthor(p) ? p : null;
}
function refresh() {
  for (const l of ["uz", "ru", "en"]) {
    revalidatePath(`/${l}/studio`, "layout");
    revalidatePath(`/${l}/grammar`, "layout");
    revalidatePath(`/${l}/vocabulary`, "layout");
    revalidatePath(`/${l}/practice`, "layout");
  }
}

/** New empty item (draft) owned by the author; opens the editor. */
export async function createLibraryItem(lang: string, kind: string) {
  const l = loc(lang);
  const me = await author();
  if (!me || !isLibraryKind(kind)) redirect(`/${l}/studio`);
  const short = randomUUID().slice(0, 8);
  const id = kind === "writing" || kind === "speaking" ? randomUUID() : kind === "grammar" ? `new-topic-${short}` : `list-${short}`;
  const doc = blankDoc(kind, id);
  const res = await saveDoc(kind, kind === "grammar" ? null : id, doc, { status: "draft", authorId: me.id });
  if ("error" in res) redirect(`/${l}/studio/library/${kind}?error=create`);
  redirect(`/${l}/studio/library/${kind}/${res.id}`);
}

/** Save the editor's document. Drafts may have problems; they are listed so the author can fix them. */
export async function saveLibraryItem<K extends LibraryKind>(kind: K, id: string, doc: LibraryDoc[K]): Promise<LibraryResult> {
  const me = await author();
  if (!me || !isLibraryKind(kind)) return { ok: false, error: "forbidden" };
  const access = await libraryAccess(me, kind, id);
  if (!access?.canEdit) return { ok: false, error: "forbidden" };
  if (JSON.stringify(doc).length > 400_000) return { ok: false, error: "too-big" };
  // the identity of an item does not change in the editor
  if (kind === "vocab") (doc as LibraryDoc["vocab"]).topic = id;
  if (kind === "writing" || kind === "speaking") (doc as LibraryDoc["writing"]).slug = id;
  const problems = validateDoc(kind, doc);
  // a published item may only be changed into another valid version
  if (access.status === "published" && problems.length) return { ok: false, error: "problems", problems };
  const res = await saveDoc(kind, id, doc);
  if ("error" in res) return { ok: false, error: res.error === "slug-taken" ? "slug-taken" : "save" };
  refresh();
  return { ok: true, problems };
}

async function check(kind: LibraryKind, id: string) {
  const doc = await loadDoc(kind, id);
  return doc ? validateDoc(kind, doc) : ["not found"];
}

export async function submitLibraryItem(kind: LibraryKind, id: string): Promise<LibraryResult> {
  const me = await author();
  const access = me ? await libraryAccess(me, kind, id) : null;
  if (!access?.canEdit || access.status !== "draft") return { ok: false, error: "forbidden" };
  const problems = await check(kind, id);
  if (problems.length) return { ok: false, error: "problems", problems };
  await setStatus(kind, id, "in_review");
  refresh();
  return { ok: true, problems: [] };
}

/** Admin only; re-runs every check so broken content never reaches students. */
export async function publishLibraryItem(kind: LibraryKind, id: string): Promise<LibraryResult> {
  const me = await author();
  if (!me || !isAdmin(me)) return { ok: false, error: "forbidden" };
  const problems = await check(kind, id);
  if (problems.length) return { ok: false, error: "problems", problems };
  await setStatus(kind, id, "published");
  await createAdminClient().from("audit_log").insert({ actor_id: me.id, action: "content.publish", entity: TABLE[kind], details: { id } });
  refresh();
  return { ok: true, problems: [] };
}

export async function returnLibraryItem(kind: LibraryKind, id: string, note: string): Promise<LibraryResult> {
  const me = await author();
  if (!me || !isAdmin(me)) return { ok: false, error: "forbidden" };
  await setStatus(kind, id, "draft", note.trim().slice(0, 2000) || null);
  refresh();
  return { ok: true, problems: [] };
}

/** Admin only: hide from students (kept; can be published again). Sets used in a mock stay published. */
export async function archiveLibraryItem(kind: LibraryKind, id: string): Promise<LibraryResult> {
  const me = await author();
  if (!me || !isAdmin(me)) return { ok: false, error: "forbidden" };
  const mock = await mockSetIds();
  if ((kind === "writing" && mock.W.has(id)) || (kind === "speaking" && mock.S.has(id))) return { ok: false, error: "in-mock" };
  await setStatus(kind, id, "archived");
  refresh();
  return { ok: true, problems: [] };
}

/** Delete a draft that nobody has used; anything students have used is archived instead. */
export async function deleteLibraryItem(lang: string, kind: string, id: string) {
  const l = loc(lang);
  const me = await author();
  if (!me || !isLibraryKind(kind)) redirect(`/${l}/studio`);
  const access = await libraryAccess(me, kind, id);
  if (!access || !(isAdmin(me) || (access.own && access.status === "draft"))) redirect(`/${l}/studio/library/${kind}/${id}`);
  const mock = await mockSetIds();
  if ((kind === "writing" && mock.W.has(id)) || (kind === "speaking" && mock.S.has(id))) redirect(`/${l}/studio/library/${kind}/${id}?error=in-mock`);
  if (await isInUse(kind, id)) await setStatus(kind, id, "archived");
  else {
    const admin = createAdminClient();
    if (kind === "vocab") await admin.from("vocab_items").delete().eq("topic", id);
    await admin.from(TABLE[kind]).delete().eq(KEY[kind], id);
  }
  refresh();
  redirect(`/${l}/studio/library/${kind}`);
}

const MEDIA: Record<string, { ext: string; kind: "image" | "audio"; max: number }> = {
  "image/jpeg": { ext: "jpg", kind: "image", max: 5_000_000 },
  "image/png": { ext: "png", kind: "image", max: 5_000_000 },
  "image/webp": { ext: "webp", kind: "image", max: 5_000_000 },
  "audio/mpeg": { ext: "mp3", kind: "audio", max: 10_000_000 },
};

/** One-time upload link for a picture or examiner audio of a Speaking set (private studio bucket). */
export async function requestLibraryUpload(id: string, mime: string, size: number): Promise<{ ok: true; path: string; token: string } | { ok: false; error: string }> {
  const me = await author();
  const m = MEDIA[mime];
  if (!me || !m || !z.uuid().safeParse(id).success) return { ok: false, error: "type" };
  if (size > m.max) return { ok: false, error: "size" };
  const access = await libraryAccess(me, "speaking", id);
  if (!access?.canEdit) return { ok: false, error: "forbidden" };
  const path = `library/speaking/${id}/${randomUUID()}.${m.ext}`;
  const { data, error } = await createAdminClient().storage.from(STUDIO_BUCKET).createSignedUploadUrl(path);
  return error || !data ? { ok: false, error: "upload" } : { ok: true, path, token: data.token };
}

/** After the upload: register the file and return its reference for the document ("asset:<id>"). */
export async function attachLibraryMedia(id: string, path: string, mime: string): Promise<{ ok: true; ref: string; url: string | null } | { ok: false }> {
  const me = await author();
  if (!me || !MEDIA[mime] || !path.startsWith(`library/speaking/${id}/`)) return { ok: false };
  const access = await libraryAccess(me, "speaking", id);
  if (!access?.canEdit) return { ok: false };
  const admin = createAdminClient();
  const folder = path.slice(0, path.lastIndexOf("/"));
  const name = path.slice(path.lastIndexOf("/") + 1);
  const { data: files } = await admin.storage.from(STUDIO_BUCKET).list(folder, { search: name });
  if (!files?.some((f) => f.name === name)) return { ok: false };
  const { data, error } = await admin.from("media_assets").insert({ bucket: STUDIO_BUCKET, path, mime_type: mime, source_label: "CEFR75.uz studio", uploaded_by: me.id }).select("id").single();
  if (error || !data) return { ok: false };
  const { data: url } = await admin.storage.from(STUDIO_BUCKET).createSignedUrl(path, 60 * 60 * 3);
  return { ok: true, ref: `asset:${data.id}`, url: url?.signedUrl ?? null };
}
