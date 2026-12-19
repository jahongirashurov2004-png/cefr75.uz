import Link from "next/link";
import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateFeedback } from "@/modules/feedback/actions";
import { FEEDBACK_STATUSES, type FeedbackStatus } from "@/modules/feedback/validate";
import { Badge, Card, PageTitle } from "@/components/ui";

const TONE: Record<FeedbackStatus, "brand" | "grey" | "mint"> = { new: "brand", seen: "grey", resolved: "mint" };

/** Platform admin: reports sent with the Feedback button. */
export default async function FeedbackInbox({ params, searchParams }: PageProps<"/[lang]/studio/feedback">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const sp = await searchParams;
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile || profile.role !== "platform_admin") notFound();
  const t = dict.feedback as unknown as Record<string, string>;
  const filter = FEEDBACK_STATUSES.find((s) => s === sp.status) ?? (sp.status === "all" ? "all" : "new");

  const admin = createAdminClient();
  let q = admin.from("feedback").select("id, category, message, page, status, admin_note, created_at, user:profiles(full_name, email, role)").order("created_at", { ascending: false }).limit(200);
  if (filter !== "all") q = q.eq("status", filter);
  const [{ data: rows }, { data: counts }] = await Promise.all([q, admin.from("feedback").select("status")]);
  const count = (s: string) => (counts ?? []).filter((c) => s === "all" || c.status === s).length;
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short" });

  return (
    <div className="space-y-6">
      <PageTitle title={t.inboxTitle} subtitle={t.inboxIntro} />
      <div className="flex flex-wrap gap-2 text-sm">
        {[...FEEDBACK_STATUSES, "all" as const].map((s) => (
          <Link
            key={s}
            href={`/${lang}/studio/feedback?status=${s}`}
            className={`rounded-full border px-3 py-1 font-medium ${filter === s ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted hover:border-brand-500"}`}
          >
            {t[`status_${s}`]} ({count(s)})
          </Link>
        ))}
      </div>
      {!rows?.length ? (
        <Card><p className="text-sm text-muted">{t.inboxEmpty}</p></Card>
      ) : (
        <div className="space-y-3">
          {rows.map((r) => {
            const user = (Array.isArray(r.user) ? r.user[0] : r.user) as { full_name: string | null; email: string | null; role: string } | null;
            return (
              <Card key={r.id} className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <Badge tone={TONE[r.status as FeedbackStatus]}>{t[`status_${r.status}`]}</Badge>
                  <Badge tone="violet">{t[`cat_${r.category}`]}</Badge>
                  <span>{date.format(new Date(r.created_at))}</span>
                  <span>·</span>
                  <span>{user ? `${user.full_name ?? "—"} (${user.email ?? "—"}, ${user.role})` : t.deletedUser}</span>
                  {r.page && (
                    <>
                      <span>·</span>
                      <Link href={r.page} className="font-medium text-brand-700 hover:underline">{r.page}</Link>
                    </>
                  )}
                </div>
                <p className="whitespace-pre-wrap text-sm">{r.message}</p>
                <form action={updateFeedback.bind(null, lang, r.id)} className="flex flex-wrap items-center gap-2">
                  <select name="status" defaultValue={r.status} className="rounded-xl border border-line px-2 py-1.5 text-sm">
                    {FEEDBACK_STATUSES.map((s) => (
                      <option key={s} value={s}>{t[`status_${s}`]}</option>
                    ))}
                  </select>
                  <input name="note" defaultValue={r.admin_note ?? ""} maxLength={2000} placeholder={t.notePlaceholder} className="min-w-0 flex-1 rounded-xl border border-line px-3 py-1.5 text-sm" />
                  <button className="rounded-xl bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700">{t.save}</button>
                </form>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
