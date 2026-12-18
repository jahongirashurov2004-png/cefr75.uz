import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { Card, PageTitle } from "@/components/ui";

export default async function SchoolHome({ params }: PageProps<"/[lang]/school">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <div>
      <PageTitle title={dict.school.title} />
      <Card>
        <p className="text-sm text-muted">{dict.school.intro}</p>
      </Card>
    </div>
  );
}
