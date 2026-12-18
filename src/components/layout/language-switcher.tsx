"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { locales, localeNames, type Locale } from "@/i18n/config";

export function LanguageSwitcher({ current, label }: { current: Locale; label: string }) {
  const pathname = usePathname();
  const search = useSearchParams();
  const rest = pathname.split("/").slice(2).join("/");
  const query = search.toString();
  return (
    <nav aria-label={label} className="flex items-center gap-1 rounded-xl bg-surface p-1">
      {locales.map((l) => (
        <Link
          key={l}
          href={`/${l}${rest ? `/${rest}` : ""}${query ? `?${query}` : ""}`}
          hrefLang={l}
          aria-current={l === current ? "true" : undefined}
          title={localeNames[l]}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold uppercase transition ${
            l === current ? "bg-white text-brand-700 shadow-sm" : "text-muted hover:text-ink"
          }`}
        >
          {l}
        </Link>
      ))}
    </nav>
  );
}
