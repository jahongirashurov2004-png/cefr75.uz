import Link from "next/link";
import { Suspense } from "react";
import { getSessionProfile, homeFor } from "@/modules/auth/session";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { Locale } from "@/i18n/config";
import { LanguageSwitcher } from "./language-switcher";
import { LogoutButton } from "./logout-button";
import { MainNav } from "./main-nav";
import { navFor } from "./nav";

export async function Header({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const profile = await getSessionProfile();
  const signedIn = profile && profile.status === "active" ? profile : null;
  const home = signedIn ? `/${lang}/${homeFor(signedIn.role)}` : `/${lang}`;
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href={home} className="flex items-center gap-2 font-bold text-ink">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-violet-500 text-sm text-white">
            75
          </span>
          <span className="text-lg tracking-tight">{dict.common.appName}</span>
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <Suspense>
            <LanguageSwitcher current={lang} label={dict.common.language} />
          </Suspense>
          {profile ? (
            <>
              <span className="hidden max-w-40 truncate text-sm text-muted md:inline" title={profile.full_name ?? profile.email ?? ""}>
                {profile.full_name ?? profile.email}
              </span>
              <LogoutButton lang={lang} t={dict.common} />
            </>
          ) : (
            <>
              <Link href={`/${lang}/login`} className="rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-brand-50">
                {dict.common.login}
              </Link>
              <Link
                href={`/${lang}/signup`}
                className="hidden rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-brand-700 sm:inline-flex"
              >
                {dict.common.signup}
              </Link>
            </>
          )}
        </div>
      </div>
      {signedIn && signedIn.role !== "guardian" && <MainNav items={navFor(signedIn.role, lang, dict)} label={dict.common.menu} />}
    </header>
  );
}
