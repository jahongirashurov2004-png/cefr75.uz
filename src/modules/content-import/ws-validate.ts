/** Checks Writing and Speaking set files before import (run by the test suite). */
export type WritingSetFile = {
  slug: string;
  title: string;
  level: string;
  context: string;
  input_text: string;
  action_points: string[];
  discussion_question: string;
  tasks: { part: "1.1" | "1.2" | "2"; instructions: string; min_words: number; max_words: number; register: string; max_mark: number }[];
};
export type SpeakingSetFile = {
  slug: string;
  title: string;
  topic: string;
  media_dir: string;
  tasks: {
    part: "1.1" | "1.2" | "2" | "3";
    max_mark: number;
    prep_seconds: number;
    total_seconds?: number;
    images?: string[];
    questions: { text: string; speak_seconds?: number; audio?: string }[];
    intro_audio?: string;
    for_against?: { statement: string; for: string[]; against: string[] };
  }[];
};

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

export function validateWritingSet(w: WritingSetFile): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9-]+$/.test(w.slug)) p.push("slug");
  if (!w.title || !w.context || !w.discussion_question) p.push("title, context and Part 2 question are required");
  if (w.tasks.some((t) => !t.instructions?.trim())) p.push("every task needs instructions");
  const n = words(w.input_text);
  if (n < 40 || n > 100) p.push(`input email has ${n} words (official: about 50–80)`);
  if (w.action_points.length !== 3) p.push("the input email needs 3 action points");
  const want = { "1.1": [5, "informal"], "1.2": [5, "formal"], "2": [6, "neutral"] } as const;
  for (const part of ["1.1", "1.2", "2"] as const) {
    const t = w.tasks.find((x) => x.part === part);
    if (!t) p.push(`task ${part} missing`);
    else {
      if (t.max_mark !== want[part][0]) p.push(`task ${part}: max mark should be ${want[part][0]}`);
      if (t.register !== want[part][1]) p.push(`task ${part}: register should be ${want[part][1]}`);
      if (!t.instructions || !(t.min_words > 0) || t.max_words < t.min_words) p.push(`task ${part}: instructions or word range`);
    }
  }
  return p;
}

export function validateSpeakingSet(s: SpeakingSetFile, fileExists: (path: string) => boolean): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9-]+$/.test(s.slug)) p.push("slug");
  if (!s.title?.trim()) p.push("title is required");
  for (const t of s.tasks) if (t.questions.some((q) => !q.text?.trim())) p.push(`part ${t.part}: every question needs text`);
  const need = { "1.1": [3, 0, 5], "1.2": [3, 2, 5], "2": [3, 1, 5], "3": [1, 0, 6] } as const;
  for (const part of ["1.1", "1.2", "2", "3"] as const) {
    const t = s.tasks.find((x) => x.part === part);
    if (!t) {
      p.push(`part ${part} missing`);
      continue;
    }
    if (t.questions.length !== need[part][0]) p.push(`part ${part}: needs ${need[part][0]} question(s)`);
    if ((t.images ?? []).length !== need[part][1]) p.push(`part ${part}: needs ${need[part][1]} picture(s)`);
    if (t.max_mark !== need[part][2]) p.push(`part ${part}: max mark should be ${need[part][2]}`);
    for (const img of t.images ?? []) if (!img.startsWith("asset:") && !fileExists(`public${s.media_dir}${img}`)) p.push(`picture not found: ${s.media_dir}${img}`);
    if ((part === "2" || part === "3") && (t.prep_seconds !== 60 || t.total_seconds !== 120)) p.push(`part ${part}: 1 min preparation, 2 min speaking`);
    if (part === "3" && !(t.for_against?.statement && t.for_against.for.length >= 2 && t.for_against.against.length >= 2)) p.push("part 3 needs a statement with for and against points");
  }
  return p;
}
