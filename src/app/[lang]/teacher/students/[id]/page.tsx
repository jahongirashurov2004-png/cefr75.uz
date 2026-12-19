import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";
import { getStudentProgress } from "@/modules/progress/queries";
import { listMockAttempts } from "@/modules/exam/server";
import { Badge, Card, PageTitle } from "@/components/ui";
import { PartResults, ProgressTiles, WeakTypes } from "@/components/progress/progress-panels";

/** One student's progress. Row-Level Security: only their teachers (or an admin) can open it. */
export default async function TeacherStudentPage({ params }: PageProps<"/[lang]/teacher/students/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const dict = await getDictionary(lang);
  const supabase = await createClient();
  const { data: student } = await supabase.from("profiles").select("id, full_name, email, role").eq("id", id).maybeSingle();
  if (!student || student.role !== "student") notFound();
  const [progress, mocks] = await Promise.all([getStudentProgress(id), listMockAttempts(id)]);
  const done = mocks.filter((m) => m.result);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });
  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher`} className="text-sm font-medium text-brand-700 hover:underline">← {dict.tdash.back}</Link>
      <PageTitle title={fmt(dict.tdash.studentTitle, { name: student.full_name || student.email || "—" })} />
      <ProgressTiles p={progress} t={dict.progress} />
      {done.length > 0 && (
        <Card>
          <h2 className="font-semibold">{dict.mock.history}</h2>
          <ul className="mt-2 divide-y divide-line">
            {done.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="text-muted">{date.format(new Date(m.started_at))}</span> · <span className="font-medium">{m.title}</span>
                </span>
                <span className="flex items-center gap-2">
                  {m.sections.map((sk) => (
                    <span key={sk}>
                      {dict.mock[sk]} {m.result![sk] ?? "…"}
                    </span>
                  ))}
                  {m.result!.level ? (
                    <Badge tone="mint">{dict.mock.levels[m.result!.level as keyof typeof dict.mock.levels]}</Badge>
                  ) : (
                    <Link href={`/${lang}/teacher/marking/${m.id}`}><Badge tone="violet">{dict.mock.beingMarked}</Badge></Link>
                  )}
                  <Link href={`/${lang}/mock/result/${m.id}`} className="font-medium text-brand-700 hover:underline">{dict.mock.view}</Link>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <PartResults p={progress} t={dict.progress} lang={lang} />
        <WeakTypes p={progress} t={dict.progress} lang={lang} limit={6} />
      </div>
    </div>
  );
}
