"use client";

import { useMemo, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { archiveSet, attachMedia, deleteSet, publishSet, requestUpload, returnSet, saveSet, submitForReview } from "@/modules/studio/actions";
import { validateSet, type Problem } from "@/modules/studio/validate";
import type { StudioSet } from "@/modules/studio/templates";
import type { ContentStatus, MediaRef } from "@/modules/studio/queries";
import { PART_FORMATS, type ContentItem } from "@/modules/practice/content-format";
import { TFNI_OPTIONS } from "@/modules/practice/types";

type Dict = Record<string, string>;
export type StudioText = Dict & { status: Record<ContentStatus, string>; editor: Dict; problems: Dict; uploadErrors: Dict };

const fill = (tpl: string, v: Record<string, string | number | undefined>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const inputCls = "w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-surface";
const GAP_HINT_PARTS = new Set(["R1", "L2", "L6", "R5"]);

function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <span className="mb-1 block text-sm font-medium">
      {children}
      {hint && <span className="mt-0.5 block text-xs font-normal text-muted">{hint}</span>}
    </span>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-card border border-line bg-white p-5">
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function StudioEditor({
  lang,
  id,
  initial,
  status: initialStatus,
  reviewNote,
  canEdit,
  admin,
  media,
  partName,
  t,
}: {
  lang: string;
  id: string;
  initial: StudioSet;
  status: ContentStatus;
  reviewNote: string | null;
  canEdit: boolean;
  admin: boolean;
  media: { audio: MediaRef | null; image: MediaRef | null };
  partName: string;
  t: StudioText;
}) {
  const e = t.editor;
  const router = useRouter();
  const [set, setSet] = useState<StudioSet>(initial);
  const [dirty, setDirty] = useState(false);
  const [msg, setMsg] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [serverProblems, setServerProblems] = useState<Problem[] | null>(null);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [acceptedRaw, setAcceptedRaw] = useState<Record<number, string>>(() =>
    Object.fromEntries(initial.items.filter((i) => i.task_type === "gap_fill_open").map((i) => [i.number, (i.accepted ?? []).filter(Boolean).join(" / ")])),
  );

  const fmt = PART_FORMATS[set.exam_part];
  const isListening = set.exam_part.startsWith("L");
  const problems = useMemo(() => validateSet(set, { media: { audio: !!media.audio, image: !!media.image } }), [set, media.audio, media.image]);
  const shown = serverProblems ?? problems;

  function update(fn: (s: StudioSet) => void) {
    setSet((prev) => {
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
    setDirty(true);
    setServerProblems(null);
  }
  const updItem = (n: number, fn: (i: ContentItem) => void) => update((s) => fn(s.items.find((i) => i.number === n)!));

  async function save(): Promise<boolean> {
    if (!canEdit || !dirty) return true;
    const r = await saveSet(id, set);
    if (!r.ok) {
      setMsg({ tone: "error", text: e.saveError });
      return false;
    }
    setDirty(false);
    setMsg({ tone: "ok", text: e.saved });
    return true;
  }

  const run = (fn: () => Promise<void>) => start(async () => { setMsg(null); await fn(); });

  const onSave = () => run(async () => { await save(); });
  const onPreview = () => run(async () => { if (await save()) router.push(`/${lang}/studio/${id}/preview`); });
  const onStatus = (action: () => Promise<{ ok: boolean; problems?: Problem[] }>, okText: string) =>
    run(async () => {
      if (!(await save())) return;
      const r = await action();
      if (r.ok) {
        setMsg({ tone: "ok", text: okText });
        router.refresh();
      } else if (r.problems) setServerProblems(r.problems);
      else setMsg({ tone: "error", text: e.saveError });
    });

  const problemText = (p: Problem) => fill(t.problems[p.code] ?? p.code, { q: p.q, detail: p.detail });

  return (
    <div className="space-y-5">
      {/* Action bar */}
      <div className="sticky top-[var(--hdr)] z-20 flex flex-wrap items-center gap-2 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className="mr-auto text-sm">
          <span className="font-semibold text-violet-500">{partName}</span> · <span className="font-medium">{t.status[initialStatus]}</span>
          {dirty && <span className="ml-2 text-xs text-muted">● {e.unsaved}</span>}
        </span>
        {canEdit && (
          <button onClick={onSave} disabled={pending || !dirty} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50">
            {pending ? e.saving : e.save}
          </button>
        )}
        <button onClick={onPreview} disabled={pending} className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">
          {e.preview}
        </button>
        {canEdit && initialStatus === "draft" && (
          <button onClick={() => onStatus(() => submitForReview(id), e.submitted)} disabled={pending} className="rounded-xl border border-brand-500 px-4 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            {e.submit}
          </button>
        )}
        {admin && initialStatus !== "published" && (
          <button onClick={() => onStatus(() => publishSet(id), e.published)} disabled={pending} className="rounded-xl bg-mint-600 px-4 py-2 text-sm font-semibold text-white hover:opacity-90">
            {e.publish}
          </button>
        )}
        {admin && initialStatus === "published" && (
          <button onClick={() => onStatus(() => archiveSet(id), e.archived)} disabled={pending} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:bg-surface">
            {e.archive}
          </button>
        )}
      </div>

      {msg && <p className={`rounded-xl px-4 py-2.5 text-sm ${msg.tone === "ok" ? "bg-mint-50 text-ink" : "bg-danger-50 text-danger-600"}`}>{msg.text}</p>}
      {reviewNote && initialStatus === "draft" && (
        <div className="rounded-xl border border-violet-100 bg-violet-50 px-4 py-3 text-sm">
          <p className="font-semibold">{e.reviewNote}</p>
          <p className="mt-1 whitespace-pre-line">{reviewNote}</p>
        </div>
      )}
      {!canEdit && <p className="rounded-xl bg-surface px-4 py-2.5 text-sm text-muted">{e.readOnly}</p>}

      {/* Checks (same rules as Submit and Publish) */}
      <div className={`rounded-card border p-4 text-sm ${shown.length ? "border-violet-100 bg-violet-50" : "border-mint-100 bg-mint-50"}`}>
        {shown.length ? (
          <>
            <p className="font-semibold">{fill(e.problemsTitle, { n: shown.length })}</p>
            <ul className="mt-2 max-h-48 list-disc space-y-0.5 overflow-y-auto pl-5">
              {shown.map((p, i) => <li key={i}>{problemText(p)}</li>)}
            </ul>
          </>
        ) : (
          <p className="font-semibold">✓ {e.noProblems}</p>
        )}
      </div>

      <fieldset disabled={!canEdit || pending} className="space-y-5">
        <Section title={e.basics}>
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <label className="block">
              <Label>{e.setTitle}</Label>
              <input className={inputCls} value={set.title} maxLength={200} onChange={(ev) => update((s) => { s.title = ev.target.value; })} />
            </label>
            <label className="block">
              <Label>{e.level}</Label>
              <select className={inputCls} value={set.level} onChange={(ev) => update((s) => { s.level = ev.target.value as StudioSet["level"]; })}>
                {["B1", "B2", "C1"].map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
          </div>
          <label className="block">
            <Label>{e.instructions}</Label>
            <textarea className={inputCls} rows={2} value={set.instructions.en} onChange={(ev) => update((s) => { s.instructions.en = ev.target.value; })} />
          </label>
        </Section>

        {isListening && (
          <Section title={e.listening}>
            <MediaUpload id={id} kind="audio" label={e.audio} hint={e.audioHint} current={media.audio} t={t} />
            {set.exam_part === "L4" && <MediaUpload id={id} kind="image" label={e.image} hint={e.imageHint} current={media.image} t={t} />}
            <label className="block">
              <Label>{e.transcript}</Label>
              <textarea className={inputCls} rows={8} value={set.transcript ?? ""} onChange={(ev) => update((s) => { s.transcript = ev.target.value; })} />
            </label>
          </Section>
        )}

        {(set.stimulus.title !== undefined || set.stimulus.passage !== undefined || set.stimulus.texts || set.stimulus.paragraphs || set.stimulus.sections || (set.stimulus.options && set.exam_part !== "L4")) && (
          <Section title={e.textSection}>
            {set.stimulus.title !== undefined && (
              <label className="block">
                <Label>{e.textTitle}</Label>
                <input className={inputCls} value={set.stimulus.title} onChange={(ev) => update((s) => { s.stimulus.title = ev.target.value; })} />
              </label>
            )}
            {set.stimulus.passage !== undefined && (
              <label className="block">
                <Label hint={GAP_HINT_PARTS.has(set.exam_part) ? e.passageHint : undefined}>{e.passage}</Label>
                <textarea className={`${inputCls} font-[450] leading-7`} rows={14} value={set.stimulus.passage} onChange={(ev) => update((s) => { s.stimulus.passage = ev.target.value; })} />
              </label>
            )}
            {set.stimulus.texts?.map((tx, k) => (
              <div key={tx.number} className="rounded-xl border border-line p-3">
                <Label>{fill(e.textN, { n: tx.number })}</Label>
                <input className={`${inputCls} mb-2`} placeholder={e.textTitle} value={tx.title ?? ""} onChange={(ev) => update((s) => { s.stimulus.texts![k].title = ev.target.value; })} />
                <textarea className={inputCls} rows={4} value={tx.body} onChange={(ev) => update((s) => { s.stimulus.texts![k].body = ev.target.value; })} />
              </div>
            ))}
            {set.stimulus.paragraphs?.map((p, k) => (
              <label key={p.label} className="block">
                <Label>{fill(e.paragraphN, { n: p.label })}</Label>
                <textarea className={inputCls} rows={5} value={p.text} onChange={(ev) => update((s) => { s.stimulus.paragraphs![k].text = ev.target.value; })} />
              </label>
            ))}
            {set.stimulus.options && set.exam_part !== "L4" && (
              <div className="space-y-2">
                <label className="block">
                  <Label>{e.optionsTitle}</Label>
                  <input className={inputCls} value={set.stimulus.optionsTitle ?? ""} onChange={(ev) => update((s) => { s.stimulus.optionsTitle = ev.target.value; })} />
                </label>
                {set.stimulus.options.map((o, k) => (
                  <div key={o.key} className="flex items-center gap-2">
                    <span className="w-6 font-bold text-brand-700">{o.key}</span>
                    <input className={inputCls} value={o.text} onChange={(ev) => update((s) => { s.stimulus.options![k].text = ev.target.value; })} />
                  </div>
                ))}
              </div>
            )}
            {set.stimulus.sections && (
              <div className="space-y-3">
                <Label>{e.sections}</Label>
                {set.stimulus.sections.map((sec, k) => (
                  <div key={sec.from} className="rounded-xl border border-line p-3">
                    <p className="mb-2 text-sm font-medium text-muted">{fill(e.sectionN, { from: sec.from, to: sec.to })}</p>
                    {sec.title !== undefined && (
                      <input className={`${inputCls} mb-2`} placeholder={e.sectionTitle} value={sec.title} onChange={(ev) => update((s) => { s.stimulus.sections![k].title = ev.target.value; })} />
                    )}
                    <textarea className={inputCls} rows={2} value={sec.instructions} onChange={(ev) => update((s) => { s.stimulus.sections![k].instructions = ev.target.value; })} />
                  </div>
                ))}
              </div>
            )}
          </Section>
        )}

        <Section title={e.questions}>
          {set.items.map((item) => {
            const missingExpl = (["uz", "ru", "en"] as const).some((l) => !item.explanation?.[l]?.trim());
            return (
              <div key={item.number} className="space-y-3 rounded-xl border border-line p-4">
                <p className="font-semibold">{fill(e.questionN, { n: item.number })}</p>
                {item.stem !== undefined && (
                  <label className="block">
                    <Label>{e.stem}</Label>
                    <textarea className={inputCls} rows={item.stem.length > 80 ? 3 : 1} value={item.stem} onChange={(ev) => updItem(item.number, (i) => { i.stem = ev.target.value; })} />
                  </label>
                )}

                {(item.task_type === "mcq" || item.task_type === "choose_reply") &&
                  item.options?.map((o, k) => (
                    <div key={o.key} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={`correct-${item.number}`}
                        aria-label={`${e.correct}: ${o.key}`}
                        checked={item.correct === o.key}
                        onChange={() => updItem(item.number, (i) => { i.correct = o.key; })}
                        className="h-4 w-4 accent-[var(--color-brand-600)]"
                      />
                      <span className="w-5 font-bold text-brand-700">{o.key}</span>
                      <input className={inputCls} placeholder={fill(e.optionN, { k: o.key })} value={o.text} onChange={(ev) => updItem(item.number, (i) => { i.options![k].text = ev.target.value; })} />
                    </div>
                  ))}

                {(item.task_type === "tfni" || item.task_type === "matching_with_extras" || item.task_type === "map_labelling") && (
                  <label className="block max-w-md">
                    <Label>{e.correct}</Label>
                    <select className={inputCls} value={item.correct ?? ""} onChange={(ev) => updItem(item.number, (i) => { i.correct = ev.target.value; })}>
                      <option value="">{e.choose}</option>
                      {(item.task_type === "tfni" ? TFNI_OPTIONS : set.stimulus.options ?? []).map((o) => (
                        <option key={o.key} value={o.key}>
                          {o.text && o.text !== o.key ? `${o.key} — ${o.text.slice(0, 70)}` : o.key}
                        </option>
                      ))}
                    </select>
                  </label>
                )}

                {item.task_type === "gap_fill_open" && (
                  <label className="block max-w-md">
                    <Label hint={fill(e.acceptedHint, { rule: fmt.rule ?? "" })}>{e.accepted}</Label>
                    <input
                      className={inputCls}
                      value={acceptedRaw[item.number] ?? ""}
                      onChange={(ev) => {
                        const raw = ev.target.value;
                        setAcceptedRaw((r) => ({ ...r, [item.number]: raw }));
                        updItem(item.number, (i) => { i.accepted = raw.split("/").map((x) => x.trim()).filter(Boolean); });
                      }}
                    />
                  </label>
                )}

                <details open={missingExpl} className="rounded-xl bg-surface p-3">
                  <summary className="cursor-pointer text-sm font-medium">{e.explanations}</summary>
                  <div className="mt-2 grid gap-2">
                    {([["uz", e.explUz], ["ru", e.explRu], ["en", e.explEn]] as const).map(([l, label]) => (
                      <label key={l} className="block">
                        <span className="mb-0.5 block text-xs font-medium text-muted">{label}</span>
                        <textarea className={inputCls} rows={2} value={item.explanation?.[l] ?? ""} onChange={(ev) => updItem(item.number, (i) => { i.explanation = { ...i.explanation, [l]: ev.target.value }; })} />
                      </label>
                    ))}
                  </div>
                </details>
                <details className="rounded-xl bg-surface p-3">
                  <summary className="cursor-pointer text-sm font-medium">💡 {e.hints}</summary>
                  <p className="mt-1 text-xs text-muted">{e.hintsHelp}</p>
                  <div className="mt-2 grid gap-2">
                    {([["uz", e.explUz], ["ru", e.explRu], ["en", e.explEn]] as const).map(([l, label]) => (
                      <label key={l} className="block">
                        <span className="mb-0.5 block text-xs font-medium text-muted">{label}</span>
                        <textarea className={inputCls} rows={2} maxLength={400} value={item.hint?.[l] ?? ""} onChange={(ev) => updItem(item.number, (i) => { i.hint = { ...i.hint, [l]: ev.target.value }; })} />
                      </label>
                    ))}
                  </div>
                </details>
              </div>
            );
          })}
        </Section>
      </fieldset>

      {admin && initialStatus === "in_review" && (
        <Section title={e.returnToAuthor}>
          <textarea className={inputCls} rows={3} placeholder={e.returnNote} value={note} onChange={(ev) => setNote(ev.target.value)} />
          <button onClick={() => onStatus(() => returnSet(id, note), e.returned)} disabled={pending} className="rounded-xl border border-line px-4 py-2 text-sm font-semibold hover:bg-surface">
            {e.returnToAuthor}
          </button>
        </Section>
      )}

      {canEdit && (
        <form
          action={deleteSet.bind(null, lang, id)}
          onSubmit={(ev) => { if (!confirm(e.deleteConfirm)) ev.preventDefault(); }}
          className="text-right"
        >
          <button className="text-sm font-medium text-danger-600 hover:underline">{e.delete}</button>
        </form>
      )}
    </div>
  );
}

function MediaUpload({ id, kind, label, hint, current, t }: { id: string; kind: "audio" | "image"; label: string; hint: string; current: MediaRef | null; t: StudioText }) {
  const e = t.editor;
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const req = await requestUpload(id, kind, file.type, file.size);
      if (!req.ok) throw new Error(req.error);
      const { error: upErr } = await createClient().storage.from("content-media").uploadToSignedUrl(req.path, req.token, file, { contentType: file.type });
      if (upErr) throw new Error("upload");
      const done = await attachMedia(id, kind, req.path, file.type);
      if (!done.ok) throw new Error(done.error);
      router.refresh();
    } catch (err) {
      const code = (err as Error).message;
      setError(fill(e.uploadError, { reason: t.uploadErrors[code] ?? t.uploadErrors.upload }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Label hint={hint}>{label}</Label>
      {current?.url ? (
        kind === "audio" ? (
          <audio controls preload="none" src={current.url} className="w-full max-w-md" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={current.url} alt={label} className="max-h-72 rounded-xl border border-line" />
        )
      ) : (
        <p className="text-sm text-muted">{e.none}</p>
      )}
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold hover:bg-brand-50">
        {busy ? e.uploading : e.upload}
        <input
          type="file"
          className="sr-only"
          accept={kind === "audio" ? "audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" : "image/png,image/jpeg,image/webp"}
          disabled={busy}
          onChange={(ev) => { const f = ev.target.files?.[0]; if (f) onFile(f); ev.target.value = ""; }}
        />
      </label>
      {error && <p className="text-sm text-danger-600">{error}</p>}
    </div>
  );
}
