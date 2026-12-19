import type { Metadata } from "next";
import { notFound } from "next/navigation";
import "../globals.css";
import { hasLocale, locales } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { FeedbackButton } from "@/components/feedback/feedback-button";
import { getSessionProfile } from "@/modules/auth/session";

export async function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.meta.title, description: dict.meta.description };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [dict, profile] = await Promise.all([getDictionary(lang), getSessionProfile()]);
  return (
    <html lang={lang}>
      <body className="min-h-screen font-sans">
        <Header lang={lang} dict={dict} />
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">{children}</main>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-6 text-xs text-muted">
            <span>© {new Date().getFullYear()} CEFR75.uz · {dict.common.estimateNote}</span>
            <span className="flex gap-4 sm:ml-auto">
              <Link href={`/${lang}/privacy`} className="hover:text-ink hover:underline">{dict.legal.privacyTitle}</Link>
              <Link href={`/${lang}/terms`} className="hover:text-ink hover:underline">{dict.legal.termsTitle}</Link>
            </span>
          </div>
        </footer>
        {profile && profile.status === "active" && <FeedbackButton t={dict.feedback as unknown as Record<string, string>} />}
      </body>
    </html>
  );
}
