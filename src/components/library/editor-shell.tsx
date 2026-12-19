"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import { archiveLibraryItem, publishLibraryItem, returnLibraryItem, saveLibraryItem, submitLibraryItem, type LibraryResult } from "@/modules/library/actions";
import type { LibraryDoc, LibraryKind } from "@/modules/library/types";
import type { ContentStatus } from "@/modules/studio/queries";

export type FormProps<K extends LibraryKind> = { doc: LibraryDoc[K]; update: (fn: (d: LibraryDoc[K]) => void) => void; disabled: boolean; id: string; urls: Record<string, string>; addUrl: (ref: string, url: string) => void; t: Record<string, string> };

const tone: Record<ContentStatus, string> = { draft: "bg-surface text-muted", in_review: "bg-violet-50 text-violet-500", published: "bg-mint-50 text-mint-600", archived: "bg-danger-50 text-danger-600" };

export function EditorShell<K extends LibraryKind>({
  kind,
  id,
  initial,
  status,
  canEdit,
  admin,
  own,
  reviewNote,
  problems: initialProblems,
  urls: initialUrls,
  deleteAction,
  preview,
  t,
  Form,
}: {
  kind: K;
  id: string;
  initial: LibraryDoc[K];
  status: ContentStatus;
  canEdit: boolean;
  admin: boolean;
  own: boolean;
  reviewNote: string | null;
  problems: string[];
  urls: Record<string, string>;
  deleteAction: () => Promise<void>;
  preview?: ReactNode;
  t: Record<string, string>;
  Form: (p: FormProps<K>) => ReactNode;
}) {
  const [doc, setDoc] = useState(initial);
  const [dirty, setDirty] = useState(false);
  const [problems, setProblems] = useState(initialProblems);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [urls, setUrls] = useState(initialUrls);
  const [busy, start] = useTransition();
  const update = (fn: (d: LibraryDoc[K]) => void) => {
    setDoc((d) => {
      const c = structuredClone(d);
      fn(c);
      return c;
    });
    setDirty(true);
  };

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const run = (fn: () => Promise<LibraryResult>, okText: string, reload = false) =>
    start(async () => {
      const r = await fn();
      if (r.ok) {
        setProblems(r.problems);
        setMsg({ ok: true, text: r.problems.length ? t.savedWithProblems : okText });
        if (reload) window.location.reload();
      } else {
        if (r.problems) setProblems(r.problems);
        setMsg({ ok: false, text: t[`err_${r.error}`] ?? t.err_save });
      }
    });
  const save = () =>
    run(async () => {
      const r = await saveLibraryItem(kind, id, doc);
      if (r.ok) setDirty(false);
      return r;
    }, t.saved);

  return (
    <div className="space-y-4">
      <div className="sticky top-[var(--hdr)] z-30 flex flex-wrap items-center gap-2 rounded-card border border-line bg-white/95 p-3 shadow-sm backdrop-blur">
        <span className={`rounded-lg px-2 py-0.5 text-xs font-bold uppercase ${tone[status]}`}>{t[`status_${status}`] ?? status}</span>
        {canEdit && (
          <button disabled={busy || !dirty} onClick={save} className="rounded-xl bg-brand-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-40">
            {dirty ? t.save : t.savedShort}
          </button>
        )}
        {own && status === "draft" && !admin && (
          <button disabled={busy || dirty} onClick={() => run(() => submitLibraryItem(kind, id), t.sent, true)} className="rounded-xl border border-line px-3 py-1.5 text-sm font-semibold hover:bg-brand-50 disabled:opacity-40">
            {t.submit}
          </button>
        )}
        {admin && status !== "published" && (
          <button disabled={busy || dirty} onClick={() => run(() => publishLibraryItem(kind, id), t.published, true)} className="rounded-xl bg-mint-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-40">
            {t.publish}
          </button>
        )}
        {admin && status === "in_review" && (
          <button
            disabled={busy}
            onClick={() => {
              const note = prompt(t.returnPrompt);
              if (note !== null) run(() => returnLibraryItem(kind, id, note), t.returned, true);
            }}
            className="rounded-xl border border-line px-3 py-1.5 text-sm font-semibold hover:bg-surface"
          >
            {t.return}
          </button>
        )}
        {admin && status === "published" && (
          <button
            disabled={busy}
            onClick={() => {
              if (confirm(t.archiveConfirm)) run(() => archiveLibraryItem(kind, id), t.archived, true);
            }}
            className="rounded-xl border border-line px-3 py-1.5 text-sm hover:bg-surface"
          >
            {t.archive}
          </button>
        )}
        {msg && <span className={`text-sm ${msg.ok ? "text-mint-600" : "text-danger-600"}`}>{msg.text}</span>}
        <span className="ml-auto flex items-center gap-3">
          {preview}
          {(admin || (own && status === "draft")) && (
            <form
              action={deleteAction}
              onSubmit={(e) => {
                if (!confirm(t.deleteConfirm)) e.preventDefault();
              }}
            >
              <button className="text-sm text-danger-600 hover:underline">{t.delete}</button>
            </form>
          )}
        </span>
      </div>

      {reviewNote && status === "draft" && (
        <div className="rounded-card border border-violet-100 bg-violet-50 p-3 text-sm">
          <span className="font-semibold">{t.reviewNote}:</span> {reviewNote}
        </div>
      )}
      {!canEdit && <div className="rounded-card border border-line bg-surface p-3 text-sm text-muted">{t.readOnly}</div>}
      {problems.length > 0 && (
        <div className="rounded-card border border-danger-50 bg-danger-50 p-3 text-sm text-danger-600">
          <p className="font-semibold">{t.problemsTitle}</p>
          <ul className="mt-1 list-disc pl-5">
            {problems.slice(0, 20).map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      <Form doc={doc} update={update} disabled={!canEdit} id={id} urls={urls} addUrl={(ref, url) => setUrls((u) => ({ ...u, [ref]: url }))} t={t} />
    </div>
  );
}
