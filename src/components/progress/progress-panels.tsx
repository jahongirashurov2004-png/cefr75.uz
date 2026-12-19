import Link from "next/link";
import { fmt } from "@/i18n/get-dictionary";
import type { StudentProgress } from "@/modules/progress/queries";
import { PART_NAMES } from "@/modules/practice/types";
import { Card } from "@/components/ui";

type T = { [k: string]: string | Record<string, string>; types: Record<string, string> } & Record<"streak" | "streakBest" | "active7" | "sets" | "questions" | "minutes" | "byPart" | "best" | "last" | "notYet" | "attempts" | "weak" | "weakHint" | "weakNone" | "practise", string>;

const TYPE_SKILL: Record<string, "reading" | "listening"> = { choose_reply: "listening", map_labelling: "listening" };
const barTone = (p: number) => (p < 50 ? "bg-danger-600" : p < 75 ? "bg-violet-500" : "bg-mint-600");

export function ProgressTiles({ p, t }: { p: StudentProgress; t: T }) {
  const tiles = [
    { label: t.streak, value: p.streak.current, sub: `${fmt(t.streakBest, { n: p.streak.longest })} · ${fmt(t.active7, { n: p.streak.activeLast7 })}` },
    { label: t.sets, value: p.totals.sets },
    { label: t.questions, value: p.totals.questions },
    { label: t.minutes, value: p.totals.minutes },
  ];
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tiles.map((x) => (
        <Card key={x.label}>
          <p className="text-sm text-muted">{x.label}</p>
          <p className="mt-1 text-3xl font-bold">{x.value}</p>
          {x.sub && <p className="mt-1 text-xs text-muted">{x.sub}</p>}
        </Card>
      ))}
    </div>
  );
}

export function PartResults({ p, t, lang }: { p: StudentProgress; t: T; lang: string }) {
  return (
    <Card>
      <h2 className="font-semibold">{t.byPart}</h2>
      <div className="mt-3 grid gap-x-8 gap-y-2.5 md:grid-cols-2">
        {(["R", "L"] as const).map((k) => (
          <ul key={k} className="space-y-2.5">
            {p.parts.filter((x) => x.part.startsWith(k)).map((x) => (
              <li key={x.part}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <Link href={`/${lang}/practice/${k === "R" ? "reading" : "listening"}`} className="truncate font-medium hover:text-brand-700" title={PART_NAMES[x.part]}>
                    <span className="text-violet-500">{x.part}</span> {PART_NAMES[x.part]?.split(" — ")[1]}
                  </Link>
                  <span className="shrink-0 text-xs text-muted">
                    {x.bestPct === null ? t.notYet : `${t.best} ${x.bestPct}% · ${t.last} ${x.lastPct}% · ${fmt(t.attempts, { n: x.attempts })}`}
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-line" role="img" aria-label={`${x.part}: ${x.bestPct ?? 0}%`}>
                  {x.bestPct !== null && <div className={`h-full ${barTone(x.bestPct)}`} style={{ width: `${Math.max(x.bestPct, 2)}%` }} />}
                </div>
              </li>
            ))}
          </ul>
        ))}
      </div>
    </Card>
  );
}

export function WeakTypes({ p, t, lang, limit = 3 }: { p: StudentProgress; t: T; lang: string; limit?: number }) {
  const weak = p.types.slice(0, limit);
  return (
    <Card>
      <h2 className="font-semibold">{t.weak}</h2>
      <p className="mt-1 text-xs text-muted">{t.weakHint}</p>
      {!weak.length ? (
        <p className="mt-3 text-sm text-muted">{t.weakNone}</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {weak.map((x) => (
            <li key={x.task_type} className="flex items-center gap-3 text-sm">
              <span className="w-56 shrink-0 font-medium">{t.types[x.task_type] ?? x.task_type}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                <span className={`block h-full ${barTone(x.pct)}`} style={{ width: `${Math.max(x.pct, 2)}%` }} />
              </span>
              <span className="w-24 shrink-0 text-right text-muted">{x.pct}% · {x.correct}/{x.total}</span>
              <Link href={`/${lang}/practice/${TYPE_SKILL[x.task_type] ?? "reading"}`} className="shrink-0 font-semibold text-brand-700 hover:underline">
                {t.practise} →
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
