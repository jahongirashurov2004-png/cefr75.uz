import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getTeacherInsights } from "@/modules/progress/teacher";
import { listMyAnnouncements } from "@/modules/announcements/queries";
import { Badge, Card, PageTitle } from "@/components/ui";
import { AnnouncementList } from "@/components/announcements/announcement-list";
import { MarkAnnouncementsRead } from "@/components/announcements/mark-read";

export default async function TeacherHome({ params }: PageProps<"/[lang]/teacher">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const profile = await getSessionProfile();
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const [ins, announcements] = await Promise.all([getTeacherInsights(profile), listMyAnnouncements(profile, 3)]);
  const t = dict.tdash;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });
  const tiles = [
    { label: dict.teacher.groups, value: ins.groups, href: `/${lang}/teacher/groups` },
    { label: dict.teacher.students, value: ins.students },
    { label: t.activeWeek, value: `${ins.activeWeek} / ${ins.students}` },
    { label: t.openAssignments, value: ins.deadlines.length, href: `/${lang}/teacher/assignments` },
  ];
  const badge = (r: string | null) =>
    r === "lowScore" ? <Badge tone="violet">{t.lowScore}</Badge> : r === "inactive" ? <Badge tone="grey">{t.inactive}</Badge> : <Badge tone="mint">{t.onTrack}</Badge>;

  return (
    <div className="space-y-6">
      <PageTitle title={fmt(dict.teacher.welcome, { name: profile.full_name ?? "" })} subtitle={dict.teacher.intro} />

      {announcements.length > 0 && (
        <Card>
          <h2 className="font-semibold">{t.announcements}</h2>
          <AnnouncementList items={announcements} lang={lang} t={dict.ann} />
          <MarkAnnouncementsRead when={announcements.some((x) => x.isNew)} />
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {tiles.map((x) => {
          const body = (
            <>
              <p className="text-sm text-muted">{x.label}</p>
              <p className="mt-1 text-3xl font-bold">{x.value}</p>
            </>
          );
          return x.href ? (
            <Link key={x.label} href={x.href} className="rounded-card border border-line bg-white p-5 shadow-sm transition hover:border-brand-500">{body}</Link>
          ) : (
            <Card key={x.label}>{body}</Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">{t.deadlines}</h2>
          {!ins.deadlines.length ? (
            <p className="mt-2 text-sm text-muted">{t.noDeadlines}</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {ins.deadlines.map((a) => (
                <li key={a.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                  <Link href={`/${lang}/teacher/assignments/${a.id}`} className="font-medium hover:text-brand-700">
                    {a.title} <span className="font-normal text-muted">· {a.group?.name}</span>
                  </Link>
                  <span className="shrink-0 text-muted">
                    {a.due_at ? date.format(new Date(a.due_at)) : t.noDue} · <span className="font-semibold text-ink">{a.done}/{a.students}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card>
          <h2 className="font-semibold">{t.classWeak}</h2>
          <p className="mt-1 text-xs text-muted">{t.classWeakHint}</p>
          {!ins.classTypes.length ? (
            <p className="mt-3 text-sm text-muted">{t.classWeakNone}</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {ins.classTypes.slice(0, 4).map((x) => (
                <li key={x.task_type} className="flex items-center gap-3 text-sm">
                  <span className="w-52 shrink-0 font-medium">{dict.progress.types[x.task_type]}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                    <span className={`block h-full ${x.pct < 50 ? "bg-danger-600" : x.pct < 75 ? "bg-violet-500" : "bg-mint-600"}`} style={{ width: `${Math.max(x.pct, 2)}%` }} />
                  </span>
                  <span className="w-24 shrink-0 text-right text-muted">{x.pct}% · {x.correct}/{x.total}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card>
        <h2 className="font-semibold">{t.studentsTitle}</h2>
        <p className="mt-1 text-xs text-muted">{t.studentsHint}</p>
        {!ins.summaries.length ? (
          <p className="mt-3 text-sm text-muted">
            {t.noStudents} <Link href={`/${lang}/teacher/groups`} className="font-medium text-brand-700 hover:underline">{dict.nav.groups} →</Link>
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{t.colStudent}</th>
                  <th className="py-2 pr-3">{t.colGroup}</th>
                  <th className="py-2 pr-3" />
                  <th className="py-2 pr-3">{t.colLast}</th>
                  <th className="py-2 pr-3">{t.colAvg}</th>
                  <th className="py-2 pr-3">{t.colSets}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ins.summaries.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-medium">{s.name}</td>
                    <td className="py-2 pr-3 text-muted">{s.group}</td>
                    <td className="py-2 pr-3">{badge(s.reason)}</td>
                    <td className="py-2 pr-3 text-muted">{s.lastActive ? date.format(new Date(s.lastActive)) : t.never}</td>
                    <td className="py-2 pr-3">{s.avgPct30 === null ? "—" : `${s.avgPct30}%`}</td>
                    <td className="py-2 pr-3">{s.sets30}</td>
                    <td className="py-2 text-right">
                      <Link href={`/${lang}/teacher/students/${s.id}`} className="font-medium text-brand-700 hover:underline">{t.view}</Link>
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
