import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { releaseSetToPractice } from "@/modules/exam/form-actions";
import { sectionsOf, type Composition } from "@/modules/exam/server";
import { Badge, ButtonLink, Card, PageTitle } from "@/components/ui";

/** Platform admin: mock exam forms and the sets reserved for them. */
export default async function StudioMocks({ params }: PageProps<"/[lang]/studio/mocks">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile || profile.role !== "platform_admin") notFound();
  const t = dict.mock;
  const admin = createAdminClient();
  const [{ data: forms }, { data: attempts }, { data: mockSets }] = await Promise.all([
    admin.from("exam_forms").select("id, title, status, composition, updated_at").order("updated_at", { ascending: false }),
    admin.from("exam_attempts").select("form_id"),
    admin.from("item_groups").select("id, exam_part, title").eq("purpose", "mock").order("exam_part"),
  ]);
  const count = (id: string) => (attempts ?? []).filter((a) => a.form_id === id).length;

  return (
    <div className="space-y-6">
      <PageTitle title={t.builderTitle} subtitle={t.builderIntro} />
      <ButtonLink href={`/${lang}/studio/mocks/new`}>{t.newMock}</ButtonLink>
      <Card>
        {!forms?.length ? (
          <p className="text-sm text-muted">{t.noneAdmin}</p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-3">{t.colTitle}</th>
                <th className="py-2 pr-3">{t.colSections}</th>
                <th className="py-2 pr-3">{t.colStatus}</th>
                <th className="py-2 pr-3">{t.colAttempts}</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {forms.map((f) => (
                <tr key={f.id}>
                  <td className="py-2 pr-3 font-medium">{f.title}</td>
                  <td className="py-2 pr-3">{sectionsOf(f.composition as Composition).map((s) => t[s]).join(" + ") || "—"}</td>
                  <td className="py-2 pr-3"><Badge tone={f.status === "published" ? "mint" : "grey"}>{f.status === "published" ? t.published : t.draft}</Badge></td>
                  <td className="py-2 pr-3">{count(f.id)}</td>
                  <td className="py-2 text-right"><Link href={`/${lang}/studio/mocks/${f.id}`} className="font-medium text-brand-700 hover:underline">{t.edit}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
      <Card>
        <h2 className="font-semibold">{t.mockOnlySets}</h2>
        {!mockSets?.length ? (
          <p className="mt-2 text-sm text-muted">{t.noMockSets}</p>
        ) : (
          <ul className="mt-2 divide-y divide-line">
            {mockSets.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span><span className="font-semibold text-violet-500">{s.exam_part}</span> {s.title}</span>
                <form action={releaseSetToPractice.bind(null, lang, s.id)}>
                  <button className="text-xs font-medium text-brand-700 hover:underline">{t.release}</button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
