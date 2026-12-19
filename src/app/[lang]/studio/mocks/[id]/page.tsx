import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { Card, PageTitle } from "@/components/ui";
import { MockFormEditor } from "@/components/mock/mock-form";

/** Platform admin: create ("new") or edit a mock exam form. */
export default async function StudioMockEdit({ params }: PageProps<"/[lang]/studio/mocks/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang)) notFound();
  const isNew = id === "new";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile || profile.role !== "platform_admin") notFound();
  const t = dict.mock;
  const admin = createAdminClient();
  const [{ data: sets }, { data: wSets }, { data: sSets }, form] = await Promise.all([
    admin.from("item_groups").select("id, exam_part, title, level, purpose").eq("status", "published").in("skill", ["reading", "listening"]).order("exam_part"),
    admin.from("writing_sets").select("id, title, level").eq("status", "published").order("created_at"),
    admin.from("speaking_sets").select("id, title").eq("status", "published").order("created_at"),
    isNew ? Promise.resolve(null) : admin.from("exam_forms").select("id, title, status, composition").eq("id", id).maybeSingle().then((r) => r.data),
  ]);
  if (!isNew && !form) notFound();
  return (
    <div className="space-y-4">
      <Link href={`/${lang}/studio/mocks`} className="text-sm font-medium text-brand-700 hover:underline">← {t.builderTitle}</Link>
      <PageTitle title={isNew ? t.newMock : form!.title} />
      <Card>
        <MockFormEditor
          lang={lang}
          t={t as unknown as Record<string, string>}
          sets={(sets ?? []).map((s) => ({ id: s.id, part: s.exam_part ?? "", label: `${s.title ?? "—"}${s.level ? ` (${s.level})` : ""}${s.purpose === "mock" ? " · mock" : ""}` }))}
          writingSets={(wSets ?? []).map((s) => ({ id: s.id, label: `${s.title}${s.level ? ` (${s.level})` : ""}` }))}
          speakingSets={(sSets ?? []).map((s) => ({ id: s.id, label: s.title }))}
          initial={form ? { id: form.id, title: form.title, status: form.status, composition: form.composition as Record<string, string> } : undefined}
        />
      </Card>
    </div>
  );
}
