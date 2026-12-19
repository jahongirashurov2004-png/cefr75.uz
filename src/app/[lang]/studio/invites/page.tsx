import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { getSessionProfile } from "@/modules/auth/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { siteOrigin } from "@/lib/site-url";
import { inviteOnly } from "@/modules/invites/server";
import { setInviteActive, setInviteOnly } from "@/modules/invites/actions";
import { CreateInviteForm } from "@/components/invites/create-invite";
import { Alert, Badge, Card, PageTitle } from "@/components/ui";

const clock = () => Date.now();

/** Platform admin: invite codes for the beta, and the invite-only switch. */
export default async function InvitesPage({ params }: PageProps<"/[lang]/studio/invites">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  if (!profile || profile.role !== "platform_admin") notFound();
  const t = dict.invites as unknown as Record<string, string>;
  const [on, origin, { data: codes }] = await Promise.all([
    inviteOnly(),
    siteOrigin(),
    createAdminClient().from("invite_codes").select("code, note, max_uses, used_count, expires_at, active, created_at").order("created_at", { ascending: false }),
  ]);
  const now = clock();
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium" });

  return (
    <div className="space-y-6">
      <PageTitle title={t.title} subtitle={t.intro} />
      <Card className="space-y-3">
        <Alert tone={on ? "info" : "error"}>{on ? t.onText : t.offText}</Alert>
        <form action={setInviteOnly.bind(null, lang, !on)}>
          <button className="rounded-xl border border-line px-3 py-2 text-sm font-semibold hover:border-brand-500">{on ? t.turnOff : t.turnOn}</button>
        </form>
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">{t.newCode}</h2>
        <CreateInviteForm lang={lang} t={t} origin={origin} />
      </Card>
      <Card>
        <h2 className="mb-3 font-semibold">{t.codes}</h2>
        {!codes?.length ? (
          <p className="text-sm text-muted">{t.none}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="py-2 pr-3">{t.colCode}</th>
                  <th className="py-2 pr-3">{t.colNote}</th>
                  <th className="py-2 pr-3">{t.colUsed}</th>
                  <th className="py-2 pr-3">{t.colExpires}</th>
                  <th className="py-2 pr-3">{t.colStatus}</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {codes.map((c) => {
                  const expired = !!c.expires_at && new Date(c.expires_at).getTime() < now;
                  const full = c.used_count >= c.max_uses;
                  const state = !c.active ? "off" : expired ? "expired" : full ? "full" : "ok";
                  return (
                    <tr key={c.code}>
                      <td className="py-2 pr-3 font-mono font-semibold tracking-widest">{c.code}</td>
                      <td className="py-2 pr-3 text-muted">{c.note ?? "—"}</td>
                      <td className="py-2 pr-3">{c.used_count} / {c.max_uses}</td>
                      <td className="py-2 pr-3 text-muted">{c.expires_at ? date.format(new Date(c.expires_at)) : t.never}</td>
                      <td className="py-2 pr-3"><Badge tone={state === "ok" ? "mint" : "grey"}>{t[`state_${state}`]}</Badge></td>
                      <td className="py-2 text-right">
                        <form action={setInviteActive.bind(null, lang, c.code, !c.active)}>
                          <button className="text-xs font-medium text-brand-700 hover:underline">{c.active ? t.deactivate : t.activate}</button>
                        </form>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="mt-3 text-xs text-muted">{t.linkHint}</p>
      </Card>
    </div>
  );
}
