"use client";

import { useState, useTransition } from "react";
import { usePathname } from "next/navigation";
import { sendFeedback } from "@/modules/feedback/actions";
import { FEEDBACK_CATEGORIES } from "@/modules/feedback/validate";

/** Floating "Feedback" button on every page for signed-in users. The current page is attached automatically. */
export function FeedbackButton({ t }: { t: Record<string, string> }) {
  const page = usePathname();
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<string>("content");
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"idle" | "sent" | string>("idle");
  const [busy, start] = useTransition();

  const submit = () =>
    start(async () => {
      const r = await sendFeedback({ category, message, page });
      if ("ok" in r) {
        setState("sent");
        setMessage("");
      } else setState(r.error);
    });

  const close = () => {
    setOpen(false);
    if (state === "sent") setState("idle");
  };

  return (
    <div className="fixed bottom-4 right-4 z-30 print:hidden">
      {open ? (
        <div role="dialog" aria-label={t.title} className="w-[min(22rem,calc(100vw-2rem))] rounded-card border border-line bg-white p-4 shadow-xl">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold">{t.title}</p>
            <button onClick={close} aria-label={t.close} className="-mr-1 -mt-1 rounded-lg px-2 py-1 text-muted hover:bg-surface hover:text-ink">✕</button>
          </div>
          {state === "sent" ? (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-mint-600">✓ {t.thanks}</p>
              <button onClick={() => setState("idle")} className="text-sm font-medium text-brand-700 hover:underline">{t.another}</button>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-xs text-muted">{t.intro}</p>
              <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={t.categoryLabel}>
                {FEEDBACK_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    role="radio"
                    aria-checked={category === c}
                    onClick={() => setCategory(c)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${category === c ? "border-brand-600 bg-brand-50 text-brand-700" : "border-line text-muted hover:border-brand-500"}`}
                  >
                    {t[`cat_${c}`]}
                  </button>
                ))}
              </div>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                maxLength={2000}
                placeholder={t[`placeholder_${category}`] ?? t.placeholder_other}
                aria-label={t.messageLabel}
                className="w-full rounded-xl border border-line px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
              />
              <p className="text-xs text-muted">{t.pageNote}</p>
              {state !== "idle" && <p className="text-sm text-danger-600">{t[`error_${state}`] ?? t.error_generic}</p>}
              <button
                onClick={submit}
                disabled={busy || message.trim().length < 3}
                className="w-full rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
              >
                {busy ? "…" : t.send}
              </button>
            </div>
          )}
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="rounded-full bg-ink px-4 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-brand-700"
        >
          💬 {t.button}
        </button>
      )}
    </div>
  );
}
