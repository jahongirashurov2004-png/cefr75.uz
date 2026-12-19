import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { listMarkingQueue, listPracticeQueue, listRecentlyMarked, listRecentlyMarkedPractice, type MarkingScope } from "@/modules/marking/queries";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";

export default async function MarkingQueuePage({ params, searchParams }: PageProps<"/[lang]/teacher/marking">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.marking;
  const admin = profile.role === "platform_admin";
  const scope: MarkingScope = admin ? (sp.scope === "all" || sp.scope === "mine" ? sp.scope : "unassigned") : "mine";
  const [queue, recent, pqueue, precent] = await Promise.all([listMarkingQueue(profile, scope), listRecentlyMarked(profile), listPracticeQueue(profile, scope), listRecentlyMarkedPractice(profile)]);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const skill = (s: string) => dict.mock[s as "writing" | "speaking"] ?? s;

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={admin ? t.introAdmin : t.intro} />
      {sp.done && <Alert tone="success">{t.done}</Alert>}
      {sp.error === "access" && <Alert tone="error">{t.noAccess}</Alert>}

      {admin && (
        <nav className="flex flex-wrap gap-2 text-sm">
          {(["unassigned", "mine", "all"] as const).map((s) => (
            <Link
              key={s}
              href={`/${lang}/teacher/marking?scope=${s}`}
              className={`rounded-xl border px-3 py-1.5 ${scope === s ? "border-brand-600 bg-brand-600 text-white" : "border-line bg-white hover:bg-brand-50"}`}
            >
              {t[`scope_${s}`]}
            </Link>
          ))}
        </nav>
      )}

      <Card>
        <h2 className="font-semibold">{fmt(t.waiting, { n: queue.length })}</h2>
        {!queue.length ? (
          <p className="mt-2 text-sm text-muted">{t.empty}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{t.colStudent}</th>
                  <th className="py-2 pr-3">{t.colMock}</th>
                  <th className="py-2 pr-3">{t.colToMark}</th>
                  <th className="py-2 pr-3">{t.colSubmitted}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {queue.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2 pr-3 font-medium">
                      {q.student} {admin && q.teacherless && <Badge tone="grey">{t.noTeacher}</Badge>}
                    </td>
                    <td className="py-2 pr-3">{q.title}</td>
                    <td className="py-2 pr-3">
                      <span className="flex gap-1">
                        {q.pending.map((s) => (
                          <Badge key={s} tone="violet">{skill(s)}</Badge>
                        ))}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-muted">{q.submitted_at ? date.format(new Date(q.submitted_at)) : "—"}</td>
                    <td className="py-2 text-right">
                      <Link href={`/${lang}/teacher/marking/${q.id}`} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
                        {t.mark}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>


      <Card>
        <h2 className="font-semibold">{fmt(t.waitingPractice, { n: pqueue.length })}</h2>
        {!pqueue.length ? (
          <p className="mt-2 text-sm text-muted">{t.empty}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{t.colStudent}</th>
                  <th className="py-2 pr-3">{t.colTask}</th>
                  <th className="py-2 pr-3">{t.colSubmitted}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {pqueue.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2 pr-3 font-medium">
                      {q.student} {admin && q.teacherless && <Badge tone="grey">{t.noTeacher}</Badge>}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge tone="violet">{skill(q.skill)}</Badge> {q.title} · {q.parts.join(", ")}
                    </td>
                    <td className="py-2 pr-3 text-muted">{q.submitted_at ? date.format(new Date(q.submitted_at)) : "—"}</td>
                    <td className="py-2 text-right">
                      <Link href={`/${lang}/teacher/marking/practice/${q.id}`} className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700">
                        {t.mark}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {precent.length > 0 && (
        <Card>
          <h2 className="font-semibold">{t.recentPractice}</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {precent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="text-muted">{date.format(new Date(r.marked_at))}</span> · <span className="font-medium">{r.student}</span> · {skill(r.skill)} · {r.title}
                </span>
                <Link href={`/${lang}/teacher/marking/practice/${r.id}`} className="font-medium text-brand-700 hover:underline">{t.reopen}</Link>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {recent.length > 0 && (
        <Card>
          <h2 className="font-semibold">{t.recent}</h2>
          <ul className="mt-2 divide-y divide-line text-sm">
            {recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span>
                  <span className="text-muted">{date.format(new Date(r.marked_at))}</span> · <span className="font-medium">{r.student}</span> · {r.title}
                </span>
                <span className="flex items-center gap-2">
                  {r.level && <Badge tone="mint">{dict.mock.levels[r.level as keyof typeof dict.mock.levels]}</Badge>}
                  <Link href={`/${lang}/teacher/marking/${r.id}`} className="font-medium text-brand-700 hover:underline">{t.reopen}</Link>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
