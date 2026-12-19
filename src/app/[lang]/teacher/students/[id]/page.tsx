import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";
import { getStudentProgress } from "@/modules/progress/queries";
import { PageTitle } from "@/components/ui";
import { PartResults, ProgressTiles, WeakTypes } from "@/components/progress/progress-panels";

/** One student's progress. Row-Level Security: only their teachers (or an admin) can open it. */
export default async function TeacherStudentPage({ params }: PageProps<"/[lang]/teacher/students/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const dict = await getDictionary(lang);
  const supabase = await createClient();
  const { data: student } = await supabase.from("profiles").select("id, full_name, email, role").eq("id", id).maybeSingle();
  if (!student || student.role !== "student") notFound();
  const progress = await getStudentProgress(id);
  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.tdash.back}</Link>
      <PageTitle title={fmt(dict.tdash.studentTitle, { name: student.full_name || student.email || "—" })} />
      <ProgressTiles p={progress} t={dict.progress} />
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <PartResults p={progress} t={dict.progress} lang={lang} />
        <WeakTypes p={progress} t={dict.progress} lang={lang} limit={6} />
      </div>
    </div>
  );
}
