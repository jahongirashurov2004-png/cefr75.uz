import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { hasLocale } from "@/i18n/config";
import { fmt, getDictionary } from "@/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isObjective, MAX_MARK, PARTS, type MockSkill, type Tally } from "@/modules/exam/mock";
import { markedWork, type Composition } from "@/modules/exam/server";
import { MarkedWorkView } from "@/components/mock/marked-work";
import { PART_NAMES, TFNI_OPTIONS, type Multi } from "@/modules/practice/types";
import { Badge, Card, PageTitle } from "@/components/ui";
import { MarkerNote } from "@/components/marking/marker-note";
import { whoMarks } from "@/modules/marking/who";
import { Passage } from "@/components/practice/practice-runner";

type Breakdown = {
  sections: MockSkill[];
  raw: Partial<Record<MockSkill, { raw: number; max: number; scaled: number }>>;
  parts: Record<string, Tally>;
  types: Record<string, Tally>;
  mode: string;
  pending?: MockSkill[];
  markedRaw?: { writing: number | null; speaking: number | null };
};

const bar = (p: number) => (p < 50 ? "bg-danger-600" : p < 75 ? "bg-violet-500" : "bg-mint-600");

export default async function MockResultPage({ params }: PageProps<"/[lang]/mock/result/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !z.uuid().safeParse(id).success) notFound();
  const dict = await getDictionary(lang);
  const t = dict.mock;

  // Access: Row-Level Security lets the student, their teachers and admins read the result.
  const supabase = await createClient();
  const { data: result } = await supabase
    .from("exam_results")
    .select("listening_score, reading_score, writing_score, speaking_score, average_score, estimated_level, breakdown, created_at, label, marked_at")
    .eq("attempt_id", id)
    .maybeSingle();
  if (!result) notFound();
  const b = result.breakdown as Breakdown;
  // The student has seen the marked result: clear the "marked" notice (RLS: own notifications only).
  if (result.marked_at) {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("kind", "mock_marked").is("read_at", null).contains("payload", { attempt_id: id });
  }

  // Answer review: read on the server only after access was granted above.
  const admin = createAdminClient();
  const { data: attempt } = await admin.from("exam_attempts").select("section_deadlines, form:exam_forms(title, composition)").eq("id", id).single();
  const form = (Array.isArray(attempt?.form) ? attempt?.form[0] : attempt?.form) as { title: string; composition: Composition } | null;
  const objective = b.sections.filter(isObjective);
  const markedSkills = b.sections.filter((s) => !isObjective(s));
  const pending = b.pending ?? [];
  let markers: string[] | null = null;
  if (pending.length) {
    const { data: att } = await supabase.from("exam_attempts").select("student_id").eq("id", id).maybeSingle();
    if (att) markers = (await whoMarks(att.student_id)).teachers;
  }
  const groupIds = objective.flatMap((s) => PARTS[s].map((p) => form?.composition[p]).filter(Boolean) as string[]);
  const [{ data: groups }, { data: responses }, work] = await Promise.all([
    groupIds.length
      ? admin
          .from("item_groups")
          .select("id, exam_part, transcript, stimulus, items(id, number, task_type, stem, options, explanation, item_keys(correct_option, accepted_answers))")
          .in("id", groupIds)
      : Promise.resolve({ data: [] as never[] }),
    admin.from("attempt_responses").select("item_id, answer, is_correct").eq("attempt_id", id),
    markedSkills.length ? markedWork({ id, composition: form?.composition ?? {}, sections: b.sections }) : Promise.resolve(null),
  ]);
  const markedScore = (s: MockSkill) => (s === "writing" ? result.writing_score : result.speaking_score);
  const markedMax = (s: "writing" | "speaking") => Object.values(MAX_MARK[s]).reduce((a, x) => a + x, 0);
  const resp = new Map((responses ?? []).map((r) => [r.item_id, r]));
  const el = (lang === "ru" ? "ru" : lang === "en" ? "en" : "uz") as keyof Multi;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const skillName = (s: MockSkill) => t[s];
  const level = result.estimated_level ? t.levels[result.estimated_level as keyof typeof t.levels] : null;
  const pct = (x: Tally) => (x.total ? Math.round((100 * x.correct) / x.total) : 0);

  return (
    <div className="space-y-6">
      <Link href={`/${lang}/mock`} className="text-sm font-medium text-brand-700 hover:underline">← {t.back}</Link>
      <PageTitle title={`${t.resultTitle}: ${form?.title ?? ""}`} subtitle={`${date.format(new Date(result.created_at))}${b.mode === "practice" ? ` · ${t.untimedNote}` : ""}`} />
      {markers && <MarkerNote teachers={markers} t={{ markedByTeacher: dict.wsp.markedByTeacher, markedByTeam: dict.wsp.markedByTeam }} />}

      <div className={`grid gap-4 md:grid-cols-2 ${b.sections.length >= 3 ? "xl:grid-cols-5" : "xl:grid-cols-3"}`}>
        {b.sections.map((s) => {
          if (!isObjective(s)) {
            const score = markedScore(s);
            const raw = b.markedRaw?.[s] ?? null;
            return (
              <Card key={s}>
                <p className="text-sm text-muted">{skillName(s)}</p>
                {score === null || score === undefined ? (
                  <>
                    <p className="mt-2 text-lg font-semibold text-violet-500">{t.beingMarked}</p>
                    <p className="mt-1 text-xs text-muted">{t.beingMarkedHelp}</p>
                  </>
                ) : (
                  <>
                    <p className="mt-1 text-4xl font-bold">
                      {Number(score)}
                      <span className="text-lg font-medium text-muted"> / 75</span>
                    </p>
                    {raw !== null && <p className="mt-1 text-sm text-muted">{fmt(t.marksOf, { raw, max: markedMax(s) })}</p>}
                  </>
                )}
              </Card>
            );
          }
          const r = b.raw[s]!;
          return (
            <Card key={s}>
              <p className="text-sm text-muted">{skillName(s)}</p>
              <p className="mt-1 text-4xl font-bold">
                {r.scaled}
                <span className="text-lg font-medium text-muted"> / 75</span>
              </p>
              <p className="mt-1 text-sm text-muted">{fmt(t.raw, { raw: r.raw, max: r.max })}</p>
              <div className="relative mt-3 h-2 rounded-full bg-line" role="img" aria-label={`${r.scaled} / 75`}>
                <div className="h-full rounded-full bg-brand-500" style={{ width: `${(100 * r.scaled) / 75}%` }} />
                {[38, 51, 65].map((x) => (
                  <span key={x} className="absolute top-[-3px] h-3.5 w-px bg-ink/40" style={{ left: `${(100 * x) / 75}%` }} />
                ))}
              </div>
            </Card>
          );
        })}
        <Card className="border-brand-100 bg-brand-50">
          <p className="text-sm text-muted">{t.level}</p>
          {level ? (
            <>
              <p className="mt-1 text-4xl font-bold text-brand-700">{level}</p>
              <p className="mt-1 text-sm">
                {t.average}: <span className="font-semibold">{Number(result.average_score)}</span> / 75
              </p>
            </>
          ) : (
            <p className="mt-2 text-sm">{fmt(t.levelPending, { sections: pending.map(skillName).join(", ") })}</p>
          )}
          {b.sections.length === 1 && <p className="mt-1 text-xs text-muted">{fmt(t.onlyOne, { section: skillName(b.sections[0]) })}</p>}
        </Card>
      </div>
      <p className="text-xs text-muted">
        {t.estimate}. {t.scaleNote}
      </p>

      {work && <MarkedWorkView work={work} pending={pending} t={t as unknown as Record<string, string>} />}

      {objective.length > 0 && (
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold">{t.byPart}</h2>
          <ul className="mt-3 space-y-2.5">
            {objective.flatMap((s) => PARTS[s]).filter((p) => b.parts[p]).map((p) => (
              <li key={p}>
                <div className="flex justify-between gap-2 text-sm">
                  <span className="truncate"><span className="font-semibold text-violet-500">{p}</span> {PART_NAMES[p]?.split(" — ")[1]}</span>
                  <span className="shrink-0 text-muted">{b.parts[p].correct}/{b.parts[p].total}</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${bar(pct(b.parts[p]))}`} style={{ width: `${Math.max(pct(b.parts[p]), 2)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="font-semibold">{t.byType}</h2>
          <ul className="mt-3 space-y-2.5">
            {Object.entries(b.types).sort((x, y) => pct(x[1]) - pct(y[1])).map(([type, x]) => (
              <li key={type}>
                <div className="flex justify-between gap-2 text-sm">
                  <span>{dict.progress.types[type as keyof typeof dict.progress.types] ?? type}</span>
                  <span className="text-muted">{x.correct}/{x.total} · {pct(x)}%</span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line">
                  <div className={`h-full ${bar(pct(x))}`} style={{ width: `${Math.max(pct(x), 2)}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      )}

      {objective.length > 0 && (
      <Card>
        <h2 className="font-semibold">{t.review}</h2>
        <div className="mt-3 space-y-2">
          {objective.flatMap((s) => PARTS[s]).map((part) => {
            const g = (groups ?? []).find((x) => x.exam_part === part);
            if (!g) return null;
            const shared = ((g.stimulus as { options?: { key: string; text: string }[] } | null)?.options ?? []) as { key: string; text: string }[];
            const items = [...(g.items ?? [])].sort((a, c) => a.number - c.number);
            return (
              <details key={part} className="rounded-xl border border-line p-3">
                <summary className="cursor-pointer text-sm font-semibold">
                  {PART_NAMES[part]} <span className="font-normal text-muted">· {b.parts[part]?.correct ?? 0}/{b.parts[part]?.total ?? items.length}</span>
                </summary>
                <ul className="mt-3 divide-y divide-line">
                  {items.map((i) => {
                    const r = resp.get(i.id);
                    const key = (Array.isArray(i.item_keys) ? i.item_keys[0] : i.item_keys) as { correct_option: string | null; accepted_answers: string[] } | null;
                    const opts = (i.task_type === "tfni" ? TFNI_OPTIONS : ((i.options as { key: string; text: string }[] | null) ?? shared)) ?? [];
                    const show = (k: string | null | undefined) => {
                      if (!k) return t.noAnswer;
                      const o = opts.find((x) => x.key === k);
                      return o && o.text !== k ? `${k}) ${o.text}` : k;
                    };
                    const correct = i.task_type === "gap_fill_open" ? (key?.accepted_answers ?? []).join(" / ") : show(key?.correct_option);
                    const ok = !!r?.is_correct;
                    const ex = (i.explanation as Multi | null)?.[el];
                    return (
                      <li key={i.id} className="py-2.5 text-sm">
                        <div className="flex gap-2">
                          <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-md text-xs font-bold ${ok ? "bg-mint-50 text-mint-600" : "bg-danger-50 text-danger-600"}`}>{i.number}</span>
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {i.stem && <p className="text-muted">{i.stem}</p>}
                            {!ok && (
                              <p>
                                {t.yourAnswer}: <span className="font-medium">{i.task_type === "gap_fill_open" ? r?.answer || t.noAnswer : show(r?.answer)}</span>
                              </p>
                            )}
                            <p>
                              {t.correctAnswer}: <span className="font-semibold text-mint-600">{correct}</span>
                            </p>
                            {ex && (
                              <p className="text-muted">
                                <span className="font-medium text-ink">{t.why}:</span> {ex}
                              </p>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                {g.transcript && (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm font-medium text-brand-700">{t.transcript}</summary>
                    <div className="mt-2 rounded-xl bg-surface p-3">
                      <Passage text={g.transcript} />
                    </div>
                  </details>
                )}
              </details>
            );
          })}
        </div>
      </Card>
      )}

      <div className="flex items-center justify-between gap-2">
        <Badge tone="grey">{result.label}</Badge>
        <Link href={`/${lang}/mock`} className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">{t.again}</Link>
      </div>
    </div>
  );
}
