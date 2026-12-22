import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createClient } from "@/lib/supabase/server";
import { Badge, Card, PageTitle } from "@/components/ui";
import { listStudentAssignments } from "@/modules/assignments/queries";
import { listMyAnnouncements } from "@/modules/announcements/queries";
import { getStudentProgress } from "@/modules/progress/queries";
import { myVocabStats } from "@/modules/vocab/queries";
import { AnnouncementList } from "@/components/announcements/announcement-list";
import { MarkAnnouncementsRead } from "@/components/announcements/mark-read";
import { PartResults, ProgressTiles, WeakTypes } from "@/components/progress/progress-panels";

export default async function StudentHome({ params }: PageProps<"/[lang]/student">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const profile = await getSessionProfile();
  if (!profile) notFound(); // the layout redirects signed-out visitors; this page may render alongside it
  const supabase = await createClient();

  const [{ data: sp }, { data: memberships }, assignments, announcements, progress, { data: markedNotes }, vocab] = await Promise.all([
    supabase.from("student_profiles").select("current_level, target_level").eq("user_id", profile.id).maybeSingle(),
    supabase.from("group_members").select("group:groups(id, name, level, teacher:profiles!groups_teacher_id_fkey(full_name))").eq("student_id", profile.id),
    listStudentAssignments(profile, lang),
    listMyAnnouncements(profile),
    getStudentProgress(profile.id),
    supabase.from("notifications").select("id, payload").eq("user_id", profile.id).in("kind", ["mock_marked", "practice_marked"]).is("read_at", null).order("created_at", { ascending: false }).limit(5),
    myVocabStats(profile.id),
  ]);
  const markedIds = (markedNotes ?? []).map((n) => (n.payload as { attempt_id?: string }).attempt_id).filter(Boolean) as string[];
  const practiceMarked = (markedNotes ?? [])
    .map((n) => n.payload as { practice_id?: string; skill?: "writing" | "speaking" })
    .filter((x) => x.practice_id && x.skill);
  const { data: markedAttempts } = markedIds.length
    ? await supabase.from("exam_attempts").select("id, form:exam_forms(title), result:exam_results(estimated_level)").in("id", markedIds)
    : { data: [] };
  const marked = (markedAttempts ?? []).map((m) => {
    const f = (Array.isArray(m.form) ? m.form[0] : m.form) as { title: string } | null;
    const r = (Array.isArray(m.result) ? m.result[0] : m.result) as { estimated_level: string | null } | null;
    return { id: m.id, title: f?.title ?? "", level: r?.estimated_level ? dict.mock.levels[r.estimated_level as keyof typeof dict.mock.levels] : "—" };
  });
  const a = dict.assign as typeof dict.assign & Record<string, string>;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });

  type G = { id: string; name: string; level: string | null; teacher: { full_name: string | null } | { full_name: string | null }[] | null };
  const groups = (memberships ?? []).map((m) => (Array.isArray(m.group) ? m.group[0] : m.group) as G | null).filter(Boolean) as G[];
  const s = dict.student.sections;
  const open = [
    { name: s.reading, href: `/${lang}/practice/reading`, tone: "from-brand-50" },
    { name: s.listening, href: `/${lang}/practice/listening`, tone: "from-violet-50" },
    { name: dict.grammar.title, href: `/${lang}/grammar`, tone: "from-violet-50", text: dict.grammar.cardText },
    {
      name: dict.vocab.title,
      href: vocab.due ? `/${lang}/vocabulary/review` : `/${lang}/vocabulary`,
      tone: "from-brand-50",
      text: vocab.due ? fmt(dict.vocab.cardDue, { n: vocab.due }) : dict.vocab.cardText,
    },
    { name: dict.wsp.writingTitle, href: `/${lang}/practice/writing`, tone: "from-brand-50", text: dict.wsp.writingCard },
    { name: dict.wsp.speakingTitle, href: `/${lang}/practice/speaking`, tone: "from-violet-50", text: dict.wsp.speakingCard },
    { name: dict.mock.title, href: `/${lang}/mock`, tone: "from-mint-50", text: dict.mock.intro },
  ];

  return (
    <div className="space-y-6">
      <PageTitle title={fmt(dict.student.welcome, { name: profile.full_name ?? "" })} subtitle={dict.student.intro} />
      {practiceMarked.map((x) => (
        <div key={x.practice_id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-mint-100 bg-mint-50 px-4 py-3 text-sm">
          <span>✍️ {fmt(dict.wsp.markedNotice, { skill: x.skill === "writing" ? dict.mock.writing : dict.mock.speaking })}</span>
          <Link href={`/${lang}/practice/${x.skill}/${x.practice_id}`} className="font-semibold text-brand-700 hover:underline">{dict.marking.markedView} →</Link>
        </div>
      ))}
      {marked.map((m) => (
        <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-mint-100 bg-mint-50 px-4 py-3 text-sm">
          <span>🎉 {fmt(dict.marking.markedNotice, { title: m.title, level: m.level })}</span>
          <Link href={`/${lang}/mock/result/${m.id}`} className="font-semibold text-brand-700 hover:underline">{dict.marking.markedView} →</Link>
        </div>
      ))}
      {announcements.length > 0 && (
        <Card>
          <h2 className="font-semibold">{dict.ann.inbox}</h2>
          <AnnouncementList items={announcements} lang={lang} t={dict.ann} />
          <MarkAnnouncementsRead when={announcements.some((x) => x.isNew)} />
        </Card>
      )}
      <ProgressTiles p={progress} t={dict.progress} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <p className="text-sm text-muted">{dict.student.currentLevel}</p>
          <p className="mt-1 text-2xl font-bold">{sp?.current_level ?? <span className="text-base font-medium text-muted">{dict.student.notSet}</span>}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{dict.student.targetLevel}</p>
          <p className="mt-1 text-2xl font-bold">{sp?.target_level ?? <span className="text-base font-medium text-muted">{dict.student.notSet}</span>}</p>
        </Card>
      </div>
      <Card>
        <h2 className="font-semibold">{a.myAssignments}</h2>
        {assignments.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{a.noAssignments}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {assignments.map((x) => {
              const overdue = x.overdue;
              return (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <span className="font-medium">{x.title}</span>
                    <span className="ml-2 text-muted">{x.group_name}</span>
                    {x.due_at && <span className="ml-2 text-muted">· {fmt(a.dueOn, { date: date.format(new Date(x.due_at)) })}</span>}
                    {x.instructions && <span className="mt-0.5 block text-xs text-muted">{x.instructions}</span>}
                  </span>
                  <span className="flex items-center gap-2">
                    {x.kind && <Badge tone="violet">{a[`kind_${x.kind}`]}</Badge>}
                    {x.done ? (
                      <Badge tone="mint">
                        {x.done.score === null
                          ? x.done.marked ? a.doneMarked : a.doneSent
                          : x.done.max === 100 ? fmt(a.donePercent, { pct: x.done.score }) : fmt(a.doneScore, { score: x.done.score, max: x.done.max ?? 0 })}
                      </Badge>
                    ) : (
                      <Badge tone={overdue ? "violet" : "grey"}>{overdue ? a.overdue : a.todo}</Badge>
                    )}
                    {x.href && (
                      <Link href={x.href} className="font-semibold text-brand-700 hover:underline">
                        {x.done ? a.openAgain : a.start} →
                      </Link>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
        <PartResults p={progress} t={dict.progress} lang={lang} />
        <WeakTypes p={progress} t={dict.progress} lang={lang} />
      </div>
      <Card>
        <h2 className="font-semibold">{dict.student.myGroups}</h2>
        {groups.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{dict.student.noGroups}</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {groups.map((g) => {
              const t = Array.isArray(g.teacher) ? g.teacher[0] : g.teacher;
              return (
                <li key={g.id} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="font-medium">{g.name}</span>
                  <span className="text-muted">
                    {dict.student.teacher}: {t?.full_name ?? "—"} {g.level && <Badge>{g.level}</Badge>}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {open.map((o) => (
          <Link key={o.href} href={o.href} className={`rounded-card border border-line bg-gradient-to-br ${o.tone} to-white p-6 shadow-sm transition hover:border-brand-500`}>
            <h3 className="text-lg font-semibold">{o.name}</h3>
            <p className="mt-1 text-sm text-muted">{"text" in o ? o.text : dict.practice.intro}</p>
            <p className="mt-3 text-sm font-semibold text-brand-700">{dict.practice.start} →</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
