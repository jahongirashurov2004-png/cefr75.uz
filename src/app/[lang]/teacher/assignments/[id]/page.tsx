import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { getHomeworkReport, type SimpleReport } from "@/modules/assignments/queries";
import { homeworkHref, isMarkedKind } from "@/modules/assignments/kinds";
import type { Dictionary } from "@/i18n/get-dictionary";
import { deleteAssignment } from "@/modules/assignments/actions";
import { PART_NAMES } from "@/modules/practice/types";
import { Badge, Card, PageTitle } from "@/components/ui";
import { ConfirmButton } from "@/components/ui/confirm-button";

export default async function AssignmentReportPage({ params }: PageProps<"/[lang]/teacher/assignments/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  const found = profile ? await getHomeworkReport(profile, id) : null;
  if (!found) notFound();
  if (found.kind === "simple") return <SimpleHomeworkReport lang={lang} dict={dict} report={found.report} />;
  const report = found.report;
  const a = dict.assign;
  const { assignment: as, students, questions, max, average } = report;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });
  const doneCount = students.filter((s) => s.first).length;
  const pct = (c: number, n: number) => (n ? Math.round((100 * c) / n) : 0);

  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher/assignments`} className="text-sm font-medium text-brand-700 hover:underline">← {a.back}</Link>
      <PageTitle title={as.title} subtitle={`${as.group.name} · ${as.due_at ? fmt(a.dueOn, { date: date.format(new Date(as.due_at)) }) : a.noDeadline}`} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {as.set && <Badge tone="violet">{PART_NAMES[as.set.exam_part] ?? as.set.exam_part}</Badge>}
        <Badge>{fmt(a.doneOf, { done: doneCount, total: students.length })}</Badge>
        {average !== null && <Badge tone="mint">{fmt(a.avg, { avg: average.toFixed(1), max })}</Badge>}
        {as.set && (
          <Link href={`/${lang}/practice/set/${as.set.id}`} className="ml-auto font-medium text-brand-700 hover:underline">{a.openSet} →</Link>
        )}
      </div>
      {as.instructions && (
        <p className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm"><span className="font-semibold">{a.noteLabel}:</span> {as.instructions}</p>
      )}

      <Card>
        <h2 className="mb-3 font-semibold">{a.students}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-muted">
              <tr>
                <th className="py-2 pr-3">{a.colStudent}</th>
                <th className="py-2 pr-3">{a.colStatus}</th>
                <th className="py-2 pr-3">{a.colFirst}</th>
                <th className="py-2 pr-3">{a.colBest}</th>
                <th className="py-2 pr-3">{a.colAttempts}</th>
                <th className="py-2">{a.colWhen}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {students.map((s) => (
                <tr key={s.student_id}>
                  <td className="py-2 pr-3 font-medium">{s.name}</td>
                  <td className="py-2 pr-3">
                    {s.first ? (
                      <span className="flex gap-1">
                        <Badge tone="mint">{a.done}</Badge>
                        {s.late && <Badge tone="grey">{a.late}</Badge>}
                      </span>
                    ) : (
                      <Badge tone="grey">{a.notStarted}</Badge>
                    )}
                  </td>
                  <td className="py-2 pr-3">{s.first ? `${s.first.score} / ${max}` : "—"}</td>
                  <td className="py-2 pr-3">{s.best !== null ? `${s.best} / ${max}` : "—"}</td>
                  <td className="py-2 pr-3">{s.attempts || "—"}</td>
                  <td className="py-2 text-muted">{s.first ? date.format(new Date(s.first.completed_at)) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card>
        <h2 className="font-semibold">{a.classResults}</h2>
        <p className="mt-1 text-xs text-muted">{a.classHint}</p>
        {doneCount === 0 ? (
          <p className="mt-3 text-sm text-muted">{a.noResults}</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {questions.map((q) => {
              const p = pct(q.correct, q.total);
              return (
                <li key={q.number} className="grid gap-1 sm:grid-cols-[3rem_1fr_9rem] sm:items-center">
                  <span className="font-semibold text-brand-700">Q{q.number}</span>
                  <div>
                    {q.stem && <p className="truncate text-sm">{q.stem}</p>}
                    <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-line" role="img" aria-label={`${p}%`}>
                      <div className={`h-full ${p < 50 ? "bg-danger-600" : p < 75 ? "bg-violet-500" : "bg-mint-600"}`} style={{ width: `${p}%` }} />
                    </div>
                    {q.topWrong && <p className="mt-1 text-xs text-muted">{fmt(a.commonWrong, { answer: q.topWrong.answer, count: q.topWrong.count })}</p>}
                  </div>
                  <span className="text-sm text-muted sm:text-right">
                    {fmt(a.correctOf, { c: q.correct, n: q.total })} · {p}%
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <form action={deleteAssignment.bind(null, lang, id)} className="text-right">
        <ConfirmButton message={a.deleteConfirm} className="text-sm font-medium text-danger-600 hover:underline">{a.delete}</ConfirmButton>
      </form>
    </div>
  );
}

/** Grammar, Vocabulary, Writing and Speaking homework: who has done it, when, and the result. */
function SimpleHomeworkReport({ lang, dict, report }: { lang: string; dict: Dictionary; report: SimpleReport }) {
  const a = dict.assign as typeof dict.assign & Record<string, string>;
  const { assignment: as, students } = report;
  const ref = as.ref!;
  const marked = isMarkedKind(ref.kind);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const dueDate = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeZone: "Asia/Tashkent" });
  const done = students.filter((s) => s.done);
  const scored = done.filter((s) => s.done!.score !== null);
  const avg = scored.length ? Math.round(scored.reduce((t, s) => t + s.done!.score!, 0) / scored.length) : null;
  return (
    <div className="space-y-6">
      <Link href={`/${lang}/teacher/assignments`} className="text-sm font-medium text-brand-700 hover:underline">← {a.back}</Link>
      <PageTitle title={as.title} subtitle={`${as.group.name} · ${as.due_at ? fmt(a.dueOn, { date: dueDate.format(new Date(as.due_at)) }) : a.noDeadline}`} />
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge tone="violet">{a[`kind_${ref.kind}`]}</Badge>
        <Badge>{fmt(a.doneOf, { done: done.length, total: students.length })}</Badge>
        {avg !== null && <Badge tone="mint">{fmt(a.avgPercent, { pct: avg })}</Badge>}
        <Link href={homeworkHref(lang, ref)} className="ml-auto font-medium text-brand-700 hover:underline">{a.openSet} →</Link>
      </div>
      {as.instructions && (
        <p className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm"><span className="font-semibold">{a.noteLabel}:</span> {as.instructions}</p>
      )}
      <p className="text-sm text-muted">{a[`rule_${ref.kind}`]}</p>
      <Card>
        <h2 className="mb-3 font-semibold">{a.students}</h2>
        {!students.length ? (
          <p className="text-sm text-muted">{a.noStudents}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{a.colStudent}</th>
                  <th className="py-2 pr-3">{a.colStatus}</th>
                  <th className="py-2 pr-3">{marked ? a.colMarking : a.colResult}</th>
                  <th className="py-2">{a.colWhen}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-2 pr-3 font-medium">{s.name}</td>
                    <td className="py-2 pr-3">
                      {s.done ? <Badge tone={s.late ? "violet" : "mint"}>{s.late ? a.late : a.done}</Badge> : <Badge tone="grey">{a.notYet}</Badge>}
                    </td>
                    <td className="py-2 pr-3">
                      {!s.done ? "—" : marked ? (
                        s.done.practiceId ? (
                          <Link href={`/${lang}/teacher/marking/practice/${s.done.practiceId}`} className="font-medium text-brand-700 hover:underline">
                            {s.done.marked ? a.seeMarks : a.markNow} →
                          </Link>
                        ) : "—"
                      ) : (
                        `${s.done.score}%`
                      )}
                    </td>
                    <td className="py-2 text-muted">{s.done ? date.format(new Date(s.done.at)) : "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <form action={deleteAssignment.bind(null, lang, as.id)}>
        <ConfirmButton message={a.deleteConfirm} className="text-sm font-medium text-danger-600 hover:underline">{a.delete}</ConfirmButton>
      </form>
    </div>
  );
}
