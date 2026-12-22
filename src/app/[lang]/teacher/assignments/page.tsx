import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { listTeacherAssignments } from "@/modules/assignments/queries";
import { Card, PageTitle } from "@/components/ui";
import { CreateAssignmentForm } from "@/components/forms/panel-forms";
import { createAdminClient } from "@/lib/supabase/admin";
import { mockSetIds } from "@/modules/wsp/queries";
import { encodeChoice } from "@/modules/assignments/kinds";

export default async function TeacherAssignments({ params }: PageProps<"/[lang]/teacher/assignments">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const a = dict.assign;
  const supabase = await createClient();
  const admin = createAdminClient();
  const [{ data: groups }, { data: sets }, rows, { data: topics }, { data: lists }, { data: wsets }, { data: ssets }, mocks] = await Promise.all([
    supabase.from("groups").select("id, name").eq("teacher_id", profile.id).order("name"),
    supabase.from("item_groups").select("id, skill, exam_part, title, level").eq("status", "published").eq("purpose", "practice").in("skill", ["reading", "listening"]).order("exam_part"),
    listTeacherAssignments(profile),
    admin.from("grammar_topics").select("id, title, level, position").eq("status", "published").order("position"),
    admin.from("vocab_topics").select("slug, title").eq("status", "published").order("slug"),
    admin.from("writing_sets").select("id, title, level").eq("status", "published").order("title"),
    admin.from("speaking_sets").select("id, title").eq("status", "published").order("title"),
    mockSetIds(),
  ]);
  const name = (t: unknown) => {
    const m = (t ?? {}) as Record<string, string>;
    return m[lang] || m.en || "";
  };
  const choices = [
    ...(sets ?? []).map((s) => ({ id: encodeChoice("item_group", s.id), skill: s.skill, label: `${s.exam_part} · ${s.title ?? ""}${s.level ? ` (${s.level})` : ""}` })),
    ...(topics ?? []).map((t) => ({ id: encodeChoice("grammar_topic", t.id), skill: "grammar", label: `${name(t.title)}${t.level ? ` (${t.level})` : ""}` })),
    ...(lists ?? []).map((l) => ({ id: encodeChoice("vocab_list", l.slug), skill: "vocabulary", label: name(l.title) || l.slug })),
    ...(wsets ?? []).filter((w) => !mocks.W.has(w.id)).map((w) => ({ id: encodeChoice("writing_set", w.id), skill: "writing", label: `${w.title}${w.level ? ` (${w.level})` : ""}` })),
    ...(ssets ?? []).filter((x) => !mocks.S.has(x.id)).map((x) => ({ id: encodeChoice("speaking_set", x.id), skill: "speaking", label: x.title })),
  ];
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });

  return (
    <div className="space-y-6">
      <PageTitle title={a.title} subtitle={a.intro} />
      <Card>
        <h2 className="mb-4 font-semibold">{a.new}</h2>
        {!groups?.length ? (
          <p className="text-sm text-muted">
            {a.noGroups}{" "}
            <Link href={`/${lang}/teacher/groups`} className="font-medium text-brand-700 hover:underline">{dict.nav.groups} →</Link>
          </p>
        ) : !choices.length ? (
          <p className="text-sm text-muted">{a.noSets}</p>
        ) : (
          <CreateAssignmentForm
            lang={lang}
            m={{ ...a, ...dict.common, ...dict.auth.errors, reading: dict.nav.reading, listening: dict.nav.listening, grammar: dict.nav.grammar, vocabulary: dict.nav.vocabulary, writing: dict.nav.writing, speaking: dict.nav.speaking }}
            groups={groups}
            sets={choices}
          />
        )}
      </Card>
      <Card>
        {!rows.length ? (
          <p className="text-sm text-muted">{a.none}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{a.colTitle}</th>
                  <th className="py-2 pr-3">{a.colGroup}</th>
                  <th className="py-2 pr-3">{a.colDue}</th>
                  <th className="py-2 pr-3">{a.colDone}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3 font-medium">{r.title}</td>
                    <td className="py-2 pr-3">{r.group?.name}</td>
                    <td className="py-2 pr-3 text-muted">{r.due_at ? date.format(new Date(r.due_at)) : a.noDeadline}</td>
                    <td className="py-2 pr-3">
                      <span className="font-semibold">{r.done}</span> / {r.students}
                      <span className="ml-2 inline-block h-1.5 w-16 overflow-hidden rounded-full bg-line align-middle">
                        <span className="block h-full bg-brand-500" style={{ width: `${r.students ? (100 * r.done) / r.students : 0}%` }} />
                      </span>
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/${lang}/teacher/assignments/${r.id}`} className="font-medium text-brand-700 hover:underline">{a.open}</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
