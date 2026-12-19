import { PARTS } from "@/modules/exam/mock";

/** A content/mocks/*.json file: which bundled sets (by slug) make up one mock exam. */
export type MockFile = { slug: string; title: string; parts: Record<string, string>; W?: string; S?: string };
/** A content/reading|listening/*.json file (only the fields the importer needs). */
export type GroupFile = { purpose?: "practice" | "mock"; media_dir?: string; groups: { slug: string; exam_part: string }[] };

const OBJECTIVE_PARTS: string[] = [...PARTS.listening, ...PARTS.reading];

/** Problems with a mock definition, checked against the bundled Reading/Listening files. */
export function validateMock(m: MockFile, files: GroupFile[]): string[] {
  const out: string[] = [];
  if (!/^[a-z0-9-]+$/.test(m.slug ?? "")) out.push("slug: lowercase letters, digits and dashes only");
  if (!m.title?.trim() || m.title.length > 120) out.push("title: required, at most 120 characters");
  const known = new Map(files.flatMap((f) => f.groups.map((g) => [g.slug, { part: g.exam_part, mock: f.purpose === "mock" }] as const)));
  for (const [part, slug] of Object.entries(m.parts ?? {})) {
    if (!OBJECTIVE_PARTS.includes(part)) out.push(`${part}: not a Listening or Reading part`);
    const g = known.get(slug);
    if (!g) out.push(`${part}: no bundled set "${slug}"`);
    else if (g.part !== part) out.push(`${part}: "${slug}" is a ${g.part} set`);
    else if (!g.mock) out.push(`${part}: "${slug}" is a practice set (mock papers must come from a file with "purpose": "mock")`);
  }
  const full = (["listening", "reading"] as const).filter((s) => PARTS[s].every((p) => m.parts?.[p]));
  const partial = (["listening", "reading"] as const).filter((s) => !full.includes(s) && PARTS[s].some((p) => m.parts?.[p]));
  if (partial.length) out.push(`${partial.join(", ")}: every part is needed`);
  if (!full.length && !m.W && !m.S) out.push("the mock has no complete section");
  return out;
}
