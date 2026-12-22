/** What a piece of homework points at. Stored in assignments.content_ref. */
export const HOMEWORK_KINDS = ["item_group", "grammar_topic", "vocab_list", "writing_set", "speaking_set"] as const;
export type HomeworkKind = (typeof HOMEWORK_KINDS)[number];
export type HomeworkRef = { kind: HomeworkKind; id: string; slug?: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG = /^[a-z0-9_-]{1,60}$/;

/** A stored content_ref, checked. Vocabulary lists are keyed by slug, everything else by uuid. */
export function parseRef(raw: unknown): HomeworkRef | null {
  const r = raw as { kind?: unknown; id?: unknown; slug?: unknown } | null;
  if (!r || typeof r.kind !== "string" || typeof r.id !== "string") return null;
  const kind = HOMEWORK_KINDS.find((k) => k === r.kind);
  if (!kind) return null;
  if (kind === "vocab_list" ? !SLUG.test(r.id) : !UUID.test(r.id)) return null;
  return { kind, id: r.id, ...(typeof r.slug === "string" && SLUG.test(r.slug) ? { slug: r.slug } : {}) };
}

/** The value of one option in the teacher's "What to do" list: "kind:id". */
export const encodeChoice = (kind: HomeworkKind, id: string) => `${kind}:${id}`;
export function decodeChoice(v: unknown): { kind: HomeworkKind; id: string } | null {
  if (typeof v !== "string") return null;
  const i = v.indexOf(":");
  const ref = parseRef({ kind: v.slice(0, i), id: v.slice(i + 1) });
  return ref ? { kind: ref.kind, id: ref.id } : null;
}

/** Where the student goes to do the homework. */
export function homeworkHref(lang: string, ref: HomeworkRef): string {
  switch (ref.kind) {
    case "item_group":
      return `/${lang}/practice/set/${ref.id}`;
    case "grammar_topic":
      return ref.slug ? `/${lang}/grammar/${ref.slug}` : `/${lang}/grammar`;
    case "vocab_list":
      return `/${lang}/vocabulary/${ref.id}`;
    case "writing_set":
      return `/${lang}/practice/writing#set-${ref.id}`;
    case "speaking_set":
      return `/${lang}/practice/speaking#set-${ref.id}`;
  }
}

/** Whether a finished piece has a score out of 100 (grammar, vocabulary) or is marked by a teacher (writing, speaking). */
export const isMarkedKind = (k: HomeworkKind) => k === "writing_set" || k === "speaking_set";
