import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { deleteAnnouncement } from "@/modules/announcements/actions";
import { listSentAnnouncements } from "@/modules/announcements/queries";
import { Card, PageTitle } from "@/components/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";
import { AnnouncementForm } from "@/components/forms/panel-forms";
import { AnnouncementList } from "@/components/announcements/announcement-list";

export default async function TeacherAnnouncements({ params }: PageProps<"/[lang]/teacher/announcements">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.ann;
  const supabase = await createClient();
  const [{ data: groups }, sent] = await Promise.all([
    supabase.from("groups").select("id, name").eq("teacher_id", profile.id).order("name"),
    listSentAnnouncements(profile),
  ]);
  const admin = profile.role === "platform_admin";

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      <Card>
        <h2 className="mb-4 font-semibold">{t.new}</h2>
        {!groups?.length && !admin ? (
          <p className="text-sm text-muted">{t.noGroups}</p>
        ) : (
          <AnnouncementForm lang={lang} m={{ ...t, ...dict.common, ...dict.auth.errors }} groups={groups ?? []} canPostToAll={admin} />
        )}
      </Card>
      <Card>
        <h2 className="font-semibold">{t.sent}</h2>
        {!sent.length ? (
          <p className="mt-2 text-sm text-muted">{t.none}</p>
        ) : (
          <AnnouncementList
            items={sent}
            lang={lang}
            t={t}
            actions={(a) => (
              <form action={deleteAnnouncement.bind(null, lang, a.id)}>
                <ConfirmButton message={t.deleteConfirm} className="text-xs font-medium text-danger-600 hover:underline">{t.delete}</ConfirmButton>
              </form>
            )}
          />
        )}
      </Card>
    </div>
  );
}
