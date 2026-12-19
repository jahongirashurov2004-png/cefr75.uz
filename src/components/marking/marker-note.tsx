/** Tells a student who will mark their Writing/Speaking. */
export function MarkerNote({ teachers, t }: { teachers: string[]; t: { markedByTeacher: string; markedByTeam: string } }) {
  return (
    <p className="flex items-start gap-2 rounded-xl bg-violet-50 px-4 py-2.5 text-sm text-ink">
      <span aria-hidden>👩‍🏫</span>
      <span>{teachers.length ? t.markedByTeacher.replace("{names}", teachers.join(", ")) : t.markedByTeam}</span>
    </p>
  );
}
