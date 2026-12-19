import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink, Card, PageTitle } from "@/components/ui";

export default async function TeacherHome({ params }: PageProps<"/[lang]/teacher">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const profile = await getSessionProfile();
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const supabase = await createClient();
  const { data: groups } = await supabase.from("groups").select("id, group_members(count)").eq("teacher_id", profile.id);
  const studentCount = (groups ?? []).reduce((n, g) => n + ((g.group_members as unknown as { count: number }[])?.[0]?.count ?? 0), 0);
  return (
    <div className="space-y-6">
      <PageTitle title={fmt(dict.teacher.welcome, { name: profile.full_name ?? "" })} subtitle={dict.teacher.intro} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-sm text-muted">{dict.teacher.groups}</p>
          <p className="mt-1 text-3xl font-bold">{groups?.length ?? 0}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{dict.teacher.students}</p>
          <p className="mt-1 text-3xl font-bold">{studentCount}</p>
        </Card>
      </div>
      <ButtonLink href={`/${lang}/teacher/groups`}>{dict.teacher.groups} →</ButtonLink>
    </div>
  );
}
