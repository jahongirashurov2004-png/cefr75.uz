export const FEEDBACK_CATEGORIES = ["content", "bug", "idea", "other"] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
export const FEEDBACK_STATUSES = ["new", "seen", "resolved"] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/** Keeps only the path of the page (no host, no tokens in the query string), at most 300 characters. */
export function cleanPage(page: unknown): string | null {
  if (typeof page !== "string" || !page.startsWith("/")) return null;
  const path = page.split(/[?#]/)[0];
  return /^\/[\w\-./%]*$/.test(path) ? path.slice(0, 300) : null;
}

export function parseFeedback(input: { category?: unknown; message?: unknown; page?: unknown }):
  | { ok: true; category: FeedbackCategory; message: string; page: string | null }
  | { ok: false; error: "category" | "message" } {
  const category = FEEDBACK_CATEGORIES.find((c) => c === input.category);
  if (!category) return { ok: false, error: "category" };
  const message = typeof input.message === "string" ? input.message.trim() : "";
  if (message.length < 3 || message.length > 2000) return { ok: false, error: "message" };
  return { ok: true, category, message, page: cleanPage(input.page) };
}
