import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { createAdminClient } from "@/lib/supabase/admin";
import { Alert, Card, PageTitle } from "@/components/ui";

type OutboxPayload = { to: string; subject?: string; text: string; kind: string; channel: string };

/** Test-mode outbox: messages the mock messaging adapter stored instead of sending. Admin only (layout guard). */
export default async function AdminOutbox({ params }: PageProps<"/[lang]/admin/outbox">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const admin = createAdminClient(); // the jobs table has no API policies; read on the server only
  const { data } = await admin
    .from("jobs")
    .select("id, payload, created_at")
    .eq("kind", "outbox")
    .order("created_at", { ascending: false })
    .limit(50);
  const fmtDate = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "short", timeStyle: "short" });
  const linkify = (text: string) =>
    text.split(/(https?:\/\/\S+)/g).map((part, i) =>
      /^https?:\/\//.test(part) ? (
        <a key={i} href={part} className="break-all font-medium text-brand-700 underline">
          {part}
        </a>
      ) : (
        part
      ),
    );

  return (
    <div className="space-y-4">
      <PageTitle title={dict.admin.outbox} />
      <Alert>{dict.admin.outboxText}</Alert>
      {(data ?? []).length === 0 && <p className="text-sm text-muted">{dict.admin.outboxEmpty}</p>}
      {(data ?? []).map((row) => {
        const p = row.payload as OutboxPayload;
        return (
          <Card key={row.id}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {dict.admin.to}: <span className="font-medium text-ink">{p.to}</span> · {p.channel} · {p.kind}
              </span>
              <span>{fmtDate.format(new Date(row.created_at))}</span>
            </div>
            {p.subject && <p className="mt-2 font-semibold">{p.subject}</p>}
            <p className="mt-2 whitespace-pre-line text-sm">{linkify(p.text)}</p>
          </Card>
        );
      })}
    </div>
  );
}
