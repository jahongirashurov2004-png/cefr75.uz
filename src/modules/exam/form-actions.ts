"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionProfile } from "@/modules/auth/session";
import { defaultLocale, hasLocale } from "@/i18n/config";
import type { FormState } from "@/modules/auth/actions";
import { PARTS } from "./mock";
import { sectionsOf, type Composition } from "./server";

const ALL_PARTS = [...PARTS.listening, ...PARTS.reading];

/** Platform admin only: create or update a mock exam form from published sets (one per part). */
export async function saveMockForm(_: FormState, fd: FormData): Promise<FormState> {
  const lang = hasLocale(String(fd.get("lang"))) ? String(fd.get("lang")) : defaultLocale;
  const profile = await getSessionProfile();
  if (!profile || profile.role !== "platform_admin" || profile.status !== "active") return { error: "generic" };
  const id = String(fd.get("id") ?? "");
  const title = String(fd.get("title") ?? "").trim();
  if (!title || title.length > 120) return { error: "required" };
  const status = fd.get("status") === "published" ? "published" : "draft";
  const hide = fd.get("hide") === "on";

  const composition: Composition = {};
  for (const part of ALL_PARTS) {
    const v = String(fd.get(part) ?? "");
    if (v) {
      if (!z.uuid().safeParse(v).success) return { error: "generic" };
      composition[part] = v;
    }
  }
  // Writing and Speaking: one complete, published set each (all official tasks/parts present).
  for (const [key, table, child, need] of [
    ["W", "writing_sets", "writing_tasks", 3],
    ["S", "speaking_sets", "speaking_tasks", 4],
  ] as const) {
    const v = String(fd.get(key) ?? "");
    if (!v) continue;
    if (!z.uuid().safeParse(v).success) return { error: "generic" };
    const { data: set } = await createAdminClient().from(table).select(`id, status, tasks:${child}(id)`).eq("id", v).maybeSingle();
    if (!set || set.status !== "published" || (set.tasks ?? []).length !== need) return { error: "mockSetInvalid" };
    composition[key] = v;
  }
  const ids = ALL_PARTS.map((p) => composition[p]).filter(Boolean) as string[];
  const supabase = await createClient();
  const { data: sets } = ids.length
    ? await supabase.from("item_groups").select("id, exam_part, status").in("id", ids)
    : { data: [] as { id: string; exam_part: string; status: string }[] };
  // every chosen set must be published and belong to the part it fills
  for (const [part, gid] of Object.entries(composition).filter(([k]) => ALL_PARTS.includes(k))) {
    const s = (sets ?? []).find((x) => x.id === gid);
    if (!s || s.exam_part !== part || s.status !== "published") return { error: "mockSetInvalid" };
  }
  const sections = sectionsOf(composition);
  if (status === "published" && !sections.length) return { error: "mockIncomplete" };
  const scope = sections.length === 1 ? sections[0] : "full";

  const { data: bp } = await supabase.from("exam_blueprints").select("id").eq("code", "multilevel_en").eq("is_active", true).order("version", { ascending: false }).limit(1).single();
  if (!bp) return { error: "generic" };
  const row = { title, composition, status, scope, blueprint_id: bp.id };
  let formId = id;
  if (id && z.uuid().safeParse(id).success) {
    const { error } = await supabase.from("exam_forms").update(row).eq("id", id); // RLS: admins only
    if (error) return { error: "generic" };
  } else {
    const { data, error } = await supabase.from("exam_forms").insert({ ...row, created_by: profile.id }).select("id").single();
    if (error || !data) return { error: "generic" };
    formId = data.id;
  }
  // Keep the mock fresh: its sets no longer appear in practice or assignments.
  if (hide && ids.length) await createAdminClient().from("item_groups").update({ purpose: "mock" }).in("id", ids);
  await createAdminClient().from("audit_log").insert({ actor_id: profile.id, action: id ? "mock.update" : "mock.create", entity: "exam_forms", entity_id: formId, details: { status } });
  revalidatePath(`/${lang}/studio/mocks`);
  revalidatePath(`/${lang}/mock`);
  redirect(`/${lang}/studio/mocks`);
}

/** Return a set from mock-only back to practice. */
export async function releaseSetToPractice(lang: string, setId: string) {
  const profile = await getSessionProfile();
  if (profile?.role === "platform_admin" && z.uuid().safeParse(setId).success) {
    await createAdminClient().from("item_groups").update({ purpose: "practice" }).eq("id", setId);
  }
  revalidatePath(`/${hasLocale(lang) ? lang : defaultLocale}/studio/mocks`);
}
