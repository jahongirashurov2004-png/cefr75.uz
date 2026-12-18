import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { createClient } from "@/lib/supabase/server";
import { Card, PageTitle } from "@/components/ui";

export default async function AdminHome({ params }: PageProps<"/[lang]/admin">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const supabase = await createClient(); // admin sees all rows via RLS
  const count = async (filter?: (q: ReturnType<typeof base>) => ReturnType<typeof base>) => {
    const q = base();
    const { count: c } = await (filter ? filter(q) : q);
    return c ?? 0;
  };
  const base = () => supabase.from("profiles").select("id", { count: "exact", head: true });
  const [users, students, teachers, pending] = await Promise.all([
    count(),
    count((q) => q.eq("role", "student")),
    count((q) => q.in("role", ["teacher", "school_admin"])),
    count((q) => q.eq("status", "pending_consent")),
  ]);
  const stats = [
    { label: dict.admin.stats.users, value: users, tone: "text-brand-700" },
    { label: dict.admin.stats.students, value: students, tone: "text-ink" },
    { label: dict.admin.stats.teachers, value: teachers, tone: "text-violet-500" },
    { label: dict.admin.stats.pending, value: pending, tone: "text-mint-600" },
  ];
  return (
    <div>
      <PageTitle title={dict.admin.title} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <p className="text-sm text-muted">{s.label}</p>
            <p className={`mt-1 text-3xl font-bold ${s.tone}`}>{s.value}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}
