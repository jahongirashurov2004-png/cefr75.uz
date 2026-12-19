/**
 * Class results for an assignment — pure, so it can be tested without a database.
 * Uses each student's FIRST completed attempt after the assignment was given:
 * that shows what the class understood, before the 3-attempt practice loop.
 */
import { markItem, normalizeAnswer, type ItemKey, type TaskType } from "@/modules/practice/marking";

export type ReportItem = { id: string; number: number; task_type: TaskType; stem: string | null; options: { key: string; text: string }[] | null };
export type Attempt = { student_id: string; answers: Record<string, string | undefined>; score: number; max_score: number; completed_at: string };

export type QuestionResult = { number: number; stem: string | null; correct: number; total: number; topWrong: { answer: string; count: number } | null };
export type StudentResult = { student_id: string; attempts: number; first: Attempt | null; best: number | null; late: boolean };

export function studentResults(studentIds: string[], attempts: Attempt[], givenAt: string, dueAt: string | null): StudentResult[] {
  const since = new Date(givenAt).getTime();
  return studentIds.map((id) => {
    const mine = attempts
      .filter((a) => a.student_id === id && new Date(a.completed_at).getTime() >= since)
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at));
    const first = mine[0] ?? null;
    return {
      student_id: id,
      attempts: mine.length,
      first,
      best: mine.length ? Math.max(...mine.map((a) => a.score)) : null,
      late: !!(first && dueAt && new Date(first.completed_at) > new Date(dueAt)),
    };
  });
}

export function questionResults(items: ReportItem[], keys: Record<string, ItemKey>, firstAttempts: Attempt[]): QuestionResult[] {
  return items.map((item) => {
    let correct = 0;
    const wrong = new Map<string, number>();
    for (const a of firstAttempts) {
      const given = a.answers[item.id];
      const key = keys[item.id];
      if (key && markItem(item.task_type, given, key).correct) correct++;
      else if (given && given.trim()) {
        const k = item.task_type === "gap_fill_open" ? normalizeAnswer(given) : given.trim();
        wrong.set(k, (wrong.get(k) ?? 0) + 1);
      }
    }
    const top = [...wrong.entries()].sort((x, y) => y[1] - x[1])[0];
    return { number: item.number, stem: item.stem, correct, total: firstAttempts.length, topWrong: top ? { answer: top[0], count: top[1] } : null };
  });
}
