import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { stableId } from "@/modules/library/store";
import { validateSet } from "@/modules/studio/validate";
import { sectionsOf, type Composition } from "@/modules/exam/server";
import type { GroupFile, MockFile } from "./mock-validate";
import { validateMock } from "./mock-validate";
import type { ContentGroup } from "@/modules/practice/content-format";

/** Same ids as scripts/content-to-sql.mjs ("cefr75.uz/content/" + name), so SQL-loaded sets are updated, not duplicated. */
export const contentId = (name: string) => stableId(`content/${name}`);


/**
 * Reading content files → item_groups/items/item_keys, published. Items are updated in place (students' answers point at them).
 * A file's "purpose" is applied only when the file states it, so a set an admin hid for a mock stays hidden.
 * Listening files carry audio and are still loaded with scripts/content-to-sql.mjs; here only their hints are updated.
 */
export async function importGroupFiles(files: GroupFile[], authorId: string, skipped: string[]): Promise<{ sets: number; questions: number }> {
  const admin = createAdminClient();
  let sets = 0, questions = 0;
  for (const file of files) {
    for (const g of file.groups as unknown as ContentGroup[]) {
      if (g.exam_part.startsWith("L")) {
        // Listening: update the hints of questions that already exist (audio, keys and texts stay as loaded).
        for (const it of g.items) {
          const { error } = await admin.from("items").update({ hint: it.hint ?? null }).eq("id", contentId(`${g.slug}#${it.number}`));
          if (error) {
            skipped.push(`${g.slug}: ${error.message}`);
            break;
          }
        }
        continue;
      }
      if (!g.exam_part.startsWith("R")) continue;
      const problems = validateSet(g);
      if (problems.length) {
        skipped.push(`${g.slug}: ${problems[0].code}${problems[0].q ? ` (Q${problems[0].q})` : ""}`);
        continue;
      }
      const gid = contentId(g.slug);
      const shared = (g.stimulus as { options?: unknown[] } | undefined)?.options;
      const extras = shared ? Math.max(0, shared.length - g.items.length) : 0;
      const row: Record<string, unknown> = {
        id: gid, skill: "reading", exam_part: g.exam_part, level: g.level, title: g.title, instructions: g.instructions, stimulus: g.stimulus,
        play_count: 1, extra_options_count: extras, status: "published", author_id: authorId,
      };
      if (file.purpose) row.purpose = file.purpose;
      const { error } = await admin.from("item_groups").upsert(row, { onConflict: "id" });
      if (error) {
        skipped.push(`${g.slug}: ${error.message}`);
        continue;
      }
      const items = g.items.map((it) => ({ id: contentId(`${g.slug}#${it.number}`), group_id: gid, number: it.number, task_type: it.task_type, level: g.level, stem: it.stem ?? null, options: it.options ?? null, explanation: it.explanation ?? null, hint: it.hint ?? null }));
      const keep = items.map((i) => i.id);
      // drop questions no longer in the file (ones already answered by students stay, as their history needs them)
      const { data: old } = await admin.from("items").select("id").eq("group_id", gid);
      for (const o of (old ?? []).filter((o) => !keep.includes(o.id))) await admin.from("items").delete().eq("id", o.id);
      const r1 = await admin.from("items").upsert(items, { onConflict: "id" });
      const r2 = await admin.from("item_keys").upsert(
        g.items.map((it) => ({ item_id: contentId(`${g.slug}#${it.number}`), correct_option: it.correct ?? null, accepted_answers: it.accepted ?? [], word_limit_rule: it.rule ?? null })),
        { onConflict: "item_id" },
      );
      if (r1.error || r2.error) {
        skipped.push(`${g.slug}: ${(r1.error ?? r2.error)!.message}`);
        continue;
      }
      sets++;
      questions += items.length;
    }
  }
  return { sets, questions };
}

/** Mock definitions → published exam_forms (stable id per mock slug). Sets must already be imported and published. */
export async function importMocks(mocks: MockFile[], files: GroupFile[], authorId: string, skipped: string[]): Promise<number> {
  const admin = createAdminClient();
  const { data: bp } = await admin.from("exam_blueprints").select("id").eq("code", "multilevel_en").eq("is_active", true).order("version", { ascending: false }).limit(1).single();
  if (!bp) {
    skipped.push("mocks: no active exam blueprint");
    return 0;
  }
  let n = 0;
  for (const m of mocks) {
    const problems = validateMock(m, files);
    if (problems.length) {
      skipped.push(`${m.slug}: ${problems[0]}`);
      continue;
    }
    const composition: Composition = {};
    for (const [part, slug] of Object.entries(m.parts)) composition[part] = contentId(slug);
    if (m.W) composition.W = stableId(`writing/${m.W}`);
    if (m.S) composition.S = stableId(`speaking/${m.S}`);
    const ids = Object.entries(composition).filter(([k]) => k !== "W" && k !== "S").map(([, v]) => v as string);
    const { data: sets } = await admin.from("item_groups").select("id, status").in("id", ids);
    if ((sets ?? []).filter((s) => s.status === "published").length !== ids.length) {
      skipped.push(`${m.slug}: some of its sets are not imported or not published`);
      continue;
    }
    const sections = sectionsOf(composition);
    const { error } = await admin.from("exam_forms").upsert(
      { id: stableId(`mock/${m.slug}`), blueprint_id: bp.id, title: m.title, composition, scope: sections.length === 1 ? sections[0] : "full", status: "published", created_by: authorId },
      { onConflict: "id" },
    );
    if (error) skipped.push(`${m.slug}: ${error.message}`);
    else n++;
  }
  return n;
}
