import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { getPractice } from "@/modules/wsp/queries";
import { whoMarks } from "@/modules/marking/who";
import { MarkerNote } from "@/components/marking/marker-note";
import { deletePractice } from "@/modules/wsp/actions";
import { Alert, PageTitle } from "@/components/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { PracticeResult } from "@/components/wsp/practice-result";
import { SpeakingPractice } from "@/components/wsp/speaking-practice";

export const dynamic = "force-dynamic";

export default async function Page({ params, searchParams }: PageProps<"/[lang]/practice/speaking/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const p = await getPractice(profile, id, "student");
  if (p?.status === "marked") {
    // the student has seen the marks: clear the notice (RLS: own notifications only)
    const supabase = await createClient();
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("kind", "practice_marked").is("read_at", null).contains("payload", { practice_id: id });
  }
  if (!p || p.skill !== "speaking") notFound();
  const t = { ...(dict.mock as unknown as Record<string, string>), ...(dict.wsp as unknown as Record<string, string>) };
  const title = (p.writing ?? p.speaking)?.title ?? "";
  const { teachers } = p.status === "marked" ? { teachers: [] } : await whoMarks(profile.id);
  return (
    <div className="space-y-4">
      <Link href={`/${lang}/practice/speaking`} className="text-sm font-medium text-brand-700 hover:underline">← {t.speakingTitle}</Link>
      <PageTitle title={title} subtitle={p.parts.map((x) => t.partShort.replace("{n}", x)).join(" · ")} />
      {sp.sent && <Alert tone="success">{teachers.length ? t.sentTeacher.replace("{names}", teachers.join(", ")) : t.sentTeam}</Alert>}
      {p.status === "draft" && <MarkerNote teachers={teachers} t={{ markedByTeacher: t.markedByTeacher, markedByTeam: t.markedByTeam }} />}
      {sp.error === "empty" && <Alert tone="error">{t.errEmpty}</Alert>}
      {p.status === "submitted" && !sp.sent && <Alert>{t.waitingNotice}</Alert>}
      {p.status === "draft" ? (
        <>
          <SpeakingPractice lang={lang} id={id} set={p.speaking!} parts={p.parts} saved={p.recordings} t={t} />
          <form action={deletePractice.bind(null, lang, id)}>
            <ConfirmButton message={t.deleteConfirm} className="text-sm text-danger-600 hover:underline">
              {t.deleteDraft}
            </ConfirmButton>
          </form>
        </>
      ) : (
        <PracticeResult p={p} t={t} />
      )}
    </div>
  );
}
