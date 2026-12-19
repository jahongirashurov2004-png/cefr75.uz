import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";
import { getSessionProfile } from "@/modules/auth/session";
import { Badge, Card, Input, PageTitle } from "@/components/ui";
import { ChangeRoleForm, InviteTeacherForm } from "@/components/forms/panel-forms";

export default async function AdminUsers({ params, searchParams }: PageProps<"/[lang]/admin/users">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const me = await getSessionProfile();
  if (!me) notFound();
  const q = String((await searchParams).q ?? "").trim().slice(0, 80);

  const supabase = await createClient();
  let query = supabase
    .from("profiles")
    .select("id, full_name, email, role, status, created_at")
    .order("created_at", { ascending: false })
    .limit(100);
  if (q) {
    const safe = q.replace(/[%,()*]/g, " ");
    query = query.or(`full_name.ilike.%${safe}%,email.ilike.%${safe}%`);
  }
  const { data: users } = await query;
  const m = { ...dict.admin, ...dict.common, ...dict.auth.errors };
  const fmtDate = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium" });

  return (
    <div className="space-y-6">
      <PageTitle title={dict.admin.users} />
      <Card>
        <h2 className="font-semibold">{dict.admin.inviteTeacher}</h2>
        <p className="mb-4 mt-1 text-sm text-muted">{dict.admin.inviteText}</p>
        <InviteTeacherForm lang={lang} m={m} />
      </Card>
      <Card className="p-0">
        <form className="border-b border-line p-4">
          <Input name="q" defaultValue={q} placeholder={dict.admin.search} aria-label={dict.admin.search} />
        </form>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-surface text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">{dict.admin.name}</th>
                <th className="px-4 py-3">{dict.admin.status}</th>
                <th className="px-4 py-3">{dict.admin.joined}</th>
                <th className="px-4 py-3">{dict.admin.role}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(users ?? []).map((u) => (
                <tr key={u.id} className="align-middle">
                  <td className="px-4 py-3">
                    <p className="font-medium">{u.full_name ?? "—"}</p>
                    <p className="text-xs text-muted">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.status === "active" ? "mint" : "grey"}>{dict.status[u.status as keyof typeof dict.status]}</Badge>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted">{fmtDate.format(new Date(u.created_at))}</td>
                  <td className="px-4 py-3">
                    {u.id === me.id ? (
                      <Badge tone="violet">{dict.roles[u.role as keyof typeof dict.roles]}</Badge>
                    ) : (
                      <ChangeRoleForm lang={lang} userId={u.id} current={u.role} roles={dict.roles} m={m} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
