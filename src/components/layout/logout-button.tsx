"use client";

import { useRef } from "react";
import { logout } from "@/modules/auth/actions";

/** Log out, after a confirmation dialog (Cancel / Log out). */
export function LogoutButton({ lang, t }: { lang: string; t: { logout: string; cancel: string; logoutConfirmTitle: string; logoutConfirmText: string } }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="rounded-xl px-3 py-2 text-sm font-medium text-muted hover:bg-surface hover:text-ink"
      >
        {t.logout}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby="logout-title"
        onClick={(e) => e.target === dialog.current && dialog.current?.close()}
        className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-card border border-line bg-white p-0 shadow-xl backdrop:bg-ink/40"
      >
        <div className="space-y-4 p-6">
          <h2 id="logout-title" className="text-lg font-semibold text-ink">{t.logoutConfirmTitle}</h2>
          <p className="text-sm text-muted">{t.logoutConfirmText}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              autoFocus
              onClick={() => dialog.current?.close()}
              className="rounded-xl border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface"
            >
              {t.cancel}
            </button>
            <form action={logout}>
              <input type="hidden" name="lang" value={lang} />
              <button className="rounded-xl bg-danger-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">{t.logout}</button>
            </form>
          </div>
        </div>
      </dialog>
    </>
  );
}
