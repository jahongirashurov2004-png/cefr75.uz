import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { listTeacherAssignments } from "@/modules/assignments/queries";
import { Card, PageTitle } from "@/components/ui";
import { CreateAssignmentForm } from "@/components/forms/panel-forms";

export default async function TeacherAssignments({ params }: PageProps<"/[lang]/teacher/assignments">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const a = dict.assign;
  const supabase = await createClient();
  const [{ data: groups }, { data: sets }, rows] = await Promise.all([
    supabase.from("groups").select("id, name").eq("teacher_id", profile.id).order("name"),
    supabase.from("item_groups").select("id, skill, exam_part, title, level").eq("status", "published").eq("purpose", "practice").in("skill", ["reading", "listening"]).order("exam_part"),
    listTeacherAssignments(profile),
  ]);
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
        ) : !sets?.length ? (
          <p className="text-sm text-muted">{a.noSets}</p>
        ) : (
          <CreateAssignmentForm
            lang={lang}
            m={{ ...a, ...dict.common, ...dict.auth.errors, reading: dict.nav.reading, listening: dict.nav.listening }}
            groups={groups}
            sets={sets.map((s) => ({ id: s.id, skill: s.skill, label: `${s.exam_part} · ${s.title ?? ""}${s.level ? ` (${s.level})` : ""}` }))}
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
