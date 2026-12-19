import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { startMock } from "@/modules/exam/actions";
import { listMockAttempts, listPublishedForms } from "@/modules/exam/server";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";

export default async function MockHome({ params, searchParams }: PageProps<"/[lang]/mock">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile) notFound();
  const t = dict.mock;
  const [forms, history] = await Promise.all([listPublishedForms(), listMockAttempts(profile.id)]);
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  const skillName = (s: string) => t[s as "listening" | "reading" | "writing" | "speaking"] ?? s;
  const minutes: Record<string, string> = { listening: t.min45, reading: t.min60, writing: t.min60, speaking: t.min15 };

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      {sp.error === "start" && <Alert tone="error">{t.startError}</Alert>}
      {!forms.length && <p className="text-sm text-muted">{t.none}</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {forms.map((f) => {
          const open = history.find((h) => h.form_id === f.id && h.status === "in_progress");
          return (
            <Card key={f.id}>
              <h2 className="text-lg font-semibold">{f.title}</h2>
              <div className="mt-1 flex gap-2">
                {f.sections.map((s) => (
                  <Badge key={s} tone="violet">{skillName(s)}</Badge>
                ))}
              </div>
              {open ? (
                <Link href={`/${lang}/mock/attempt/${open.id}`} className="mt-4 inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  {t.resume} →
                </Link>
              ) : (
                <form action={startMock.bind(null, lang, f.id)} className="mt-4 space-y-4 text-sm">
                  <fieldset>
                    <legend className="mb-1.5 font-medium">{t.sectionsLabel}</legend>
                    {f.sections.map((sk) => (
                      <label key={sk} className="flex items-center gap-2 py-0.5">
                        <input type="checkbox" name="sections" value={sk} defaultChecked className="accent-brand-600" /> {skillName(sk)}{" "}
                        <span className="text-muted">({minutes[sk]})</span>
                      </label>
                    ))}
                    {(f.sections.includes("writing") || f.sections.includes("speaking")) && <p className="mt-1.5 text-xs text-muted">{t.markedNote}</p>}
                  </fieldset>
                  <fieldset>
                    <legend className="mb-1.5 font-medium">{t.modeLabel}</legend>
                    <label className="flex items-center gap-2 py-0.5">
                      <input type="radio" name="mode" value="exam" defaultChecked className="accent-brand-600" /> {t.examMode}
                    </label>
                    <label className="flex items-center gap-2 py-0.5">
                      <input type="radio" name="mode" value="practice" className="accent-brand-600" /> {t.practiceMode}
                    </label>
                  </fieldset>
                  <button className="rounded-xl bg-brand-600 px-5 py-2.5 font-semibold text-white hover:bg-brand-700">{t.start}</button>
                </form>
              )}
            </Card>
          );
        })}
      </div>

      {history.length > 0 && (
        <Card>
          <h2 className="mb-3 font-semibold">{t.history}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{t.colDate}</th>
                  <th className="py-2 pr-3">{t.colMock}</th>
                  <th className="py-2 pr-3">{t.colSections}</th>
                  <th className="py-2 pr-3">{t.colScore}</th>
                  <th className="py-2 pr-3">{t.colLevel}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-2 pr-3 text-muted">{date.format(new Date(h.started_at))}</td>
                    <td className="py-2 pr-3 font-medium">{h.title}</td>
                    <td className="py-2 pr-3">{h.sections.map(skillName).join(" + ")}</td>
                    <td className="py-2 pr-3">
                      {h.result
                        ? h.sections.map((sk) => {
                            const v = h.result![sk];
                            return `${skillName(sk).slice(0, 1)} ${v === null ? "…" : v}`;
                          }).join(" · ")
                        : "—"}
                    </td>
                    <td className="py-2 pr-3">
                      {h.result?.level ? (
                        <Badge tone="mint">{t.levels[h.result.level as keyof typeof t.levels]}</Badge>
                      ) : h.result ? (
                        <Badge tone="violet">{t.beingMarked}</Badge>
                      ) : (
                        <Badge tone="grey">{t.inProgress}</Badge>
                      )}
                    </td>
                    <td className="py-2 text-right">
                      <Link href={`/${lang}/mock/${h.result ? "result" : "attempt"}/${h.id}`} className="font-medium text-brand-700 hover:underline">
                        {h.result ? t.view : t.resume}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
