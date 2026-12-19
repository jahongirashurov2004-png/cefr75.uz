import type { LegalDoc } from "@/modules/legal/content";

export function LegalPage({ doc }: { doc: LegalDoc }) {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-card border border-line bg-white p-6 shadow-sm sm:p-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{doc.title}</h1>
        <p className="text-sm text-muted">{doc.updated}</p>
        <p className="text-ink">{doc.intro}</p>
      </header>
      {doc.sections.map((s) => (
        <section key={s.h} className="space-y-2">
          <h2 className="text-lg font-semibold">{s.h}</h2>
          {s.p.map((p) => (
            <p key={p} className="leading-relaxed text-ink">{p}</p>
          ))}
        </section>
      ))}
    </article>
  );
}
