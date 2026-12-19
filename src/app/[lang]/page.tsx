import { notFound } from "next/navigation";
import { hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { ButtonLink, Card } from "@/components/ui";
import { getSessionProfile, homeFor } from "@/modules/auth/session";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [{ home }, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  const me = profile?.status === "active" ? profile : null;
  const features = [
    { title: home.feature1Title, text: home.feature1Text, tone: "from-brand-50 to-white" },
    { title: home.feature2Title, text: home.feature2Text, tone: "from-violet-50 to-white" },
    { title: home.feature3Title, text: home.feature3Text, tone: "from-mint-50 to-white" },
  ];
  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-gradient-to-br from-brand-50 via-white to-violet-50 px-6 py-14 text-center sm:px-12 sm:py-20">
        <p className="mb-4 inline-flex rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-700 shadow-sm">B1 · B2 · C1</p>
        <h1 className="mx-auto max-w-3xl text-3xl font-bold tracking-tight text-ink sm:text-5xl">{home.heroTitle}</h1>
        <p className="mx-auto mt-5 max-w-2xl text-base text-muted sm:text-lg">{home.heroText}</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          {me ? (
            <div className="space-y-3">
              <p className="text-sm font-medium text-ink">{home.welcomeBack.replace("{name}", me.full_name?.split(" ")[0] ?? "")}</p>
              <ButtonLink href={`/${lang}/${homeFor(me.role)}`} className="px-6 py-3 text-base">
                {home.ctaDashboard}
              </ButtonLink>
            </div>
          ) : (
            <>
              <ButtonLink href={`/${lang}/signup`} className="px-6 py-3 text-base">
                {home.ctaStart}
              </ButtonLink>
              <ButtonLink href={`/${lang}/login`} variant="secondary" className="px-6 py-3 text-base">
                {home.ctaLogin}
              </ButtonLink>
            </>
          )}
        </div>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title} className={`bg-gradient-to-b ${f.tone}`}>
            <h2 className="text-lg font-semibold">{f.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{f.text}</p>
          </Card>
        ))}
      </section>
      <p className="text-center text-xs text-muted">{home.disclaimer}</p>
    </div>
  );
}
