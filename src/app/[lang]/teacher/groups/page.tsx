import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { removeStudentFromGroup } from "@/modules/teacher/actions";
import { Badge, Card, PageTitle } from "@/components/ui";
import { AddStudentForm, CreateGroupForm } from "@/components/forms/panel-forms";

export default async function TeacherGroups({ params }: PageProps<"/[lang]/teacher/groups">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const profile = await getSessionProfile();
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const supabase = await createClient();
  const { data: groups } = await supabase
    .from("groups")
    .select("id, name, level, created_at, group_members(student:profiles!group_members_student_id_fkey(id, full_name, email))")
    .eq("teacher_id", profile.id)
    .order("created_at", { ascending: false });

  const m = { ...dict.teacher, ...dict.common, ...dict.auth.errors };
  type Member = { student: { id: string; full_name: string | null; email: string | null } | null };

  return (
    <div className="space-y-6">
      <PageTitle title={dict.teacher.groups} />
      <Card>
        <h2 className="mb-4 font-semibold">{dict.teacher.createGroup}</h2>
        <CreateGroupForm lang={lang} m={m} />
      </Card>
      {(groups ?? []).length === 0 && <p className="text-sm text-muted">{dict.teacher.noGroups}</p>}
      {(groups ?? []).map((g) => {
        const members = (g.group_members as unknown as Member[]).map((x) => x.student).filter(Boolean) as NonNullable<Member["student"]>[];
        return (
          <Card key={g.id}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{g.name}</h2>
              <Badge>{g.level ?? dict.teacher.anyLevel}</Badge>
            </div>
            <h3 className="mt-4 text-sm font-medium text-muted">
              {dict.teacher.students} ({members.length})
            </h3>
            {members.length === 0 ? (
              <p className="mt-1 text-sm text-muted">{dict.teacher.noStudents}</p>
            ) : (
              <ul className="mt-2 divide-y divide-line">
                {members.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span>
                      <Link href={`/${lang}/teacher/students/${s.id}`} className="font-medium hover:text-brand-700 hover:underline">{s.full_name ?? "—"}</Link> <span className="text-muted">{s.email}</span>
                    </span>
                    <form action={removeStudentFromGroup}>
                      <input type="hidden" name="lang" value={lang} />
                      <input type="hidden" name="groupId" value={g.id} />
                      <input type="hidden" name="studentId" value={s.id} />
                      <button className="text-xs font-medium text-danger-600 hover:underline">{dict.teacher.remove}</button>
                    </form>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4">
              <p className="mb-2 text-sm font-medium">{dict.teacher.addStudent}</p>
              <AddStudentForm lang={lang} groupId={g.id} m={m} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
