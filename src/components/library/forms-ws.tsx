"use client";

import { useState } from "react";
import { attachLibraryMedia, requestLibraryUpload } from "@/modules/library/actions";
import { createClient } from "@/lib/supabase/client";
import type { LibraryDoc } from "@/modules/library/types";
import { Area, Box, Num, Pick, SmallButton, Text } from "./fields";
import { EditorShell, type FormProps } from "./editor-shell";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length;

// ------------------------------------------------------------------------------------------- Writing
export function WritingForm({ doc, update, disabled, t }: FormProps<"writing">) {
  const n = words(doc.input_text);
  return (
    <div className="space-y-4">
      <Box title={t.wsGeneral}>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem]">
          <Text label={t.fTitle} value={doc.title} onChange={(v) => update((d) => void (d.title = v))} disabled={disabled} />
          <Pick label={t.fLevel} value={doc.level} options={["B1", "B2", "C1"]} onChange={(v) => update((d) => void (d.level = v))} disabled={disabled} />
        </div>
      </Box>
      <Box title={t.wPart1Input}>
        <Area label={t.fContext} value={doc.context} onChange={(v) => update((d) => void (d.context = v))} disabled={disabled} rows={2} hint={t.fContextHint} />
        <Area label={t.fInputEmail} value={doc.input_text} onChange={(v) => update((d) => void (d.input_text = v))} disabled={disabled} rows={10} hint={fill(t.fInputEmailHint, { n })} />
        <div className="grid gap-2 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Text key={i} label={fill(t.fPoint, { n: i + 1 })} value={doc.action_points[i] ?? ""} onChange={(v) => update((d) => void (d.action_points[i] = v))} disabled={disabled} />
          ))}
        </div>
      </Box>
      {doc.tasks.map((task, i) => (
        <Box key={task.part} title={`${fill(t.fTask, { n: task.part })} · ${t[`reg_${task.register}`] ?? task.register} · 0–${task.max_mark}`}>
          {task.part === "2" && <Area label={t.fDiscussion} value={doc.discussion_question} onChange={(v) => update((d) => void (d.discussion_question = v))} disabled={disabled} rows={5} hint={t.fDiscussionHint} />}
          <Area label={t.fInstructions} value={task.instructions} onChange={(v) => update((d) => void (d.tasks[i].instructions = v))} disabled={disabled} rows={2} />
          <div className="flex gap-3">
            <Num label={t.fMinWords} value={task.min_words} onChange={(v) => update((d) => void (d.tasks[i].min_words = v))} disabled={disabled} />
            <Num label={t.fMaxWords} value={task.max_words} onChange={(v) => update((d) => void (d.tasks[i].max_words = v))} disabled={disabled} />
          </div>
        </Box>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------------------------------- Speaking
function Upload({ id, accept, label, onDone, disabled, t }: { id: string; accept: string; label: string; onDone: (ref: string, url: string | null) => void; disabled: boolean; t: Record<string, string> }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-500 px-2.5 py-1 text-xs font-semibold text-brand-700 ${disabled || busy ? "pointer-events-none opacity-40" : "hover:bg-brand-50"}`}>
      {busy ? t.uploading : label}
      <input
        type="file"
        accept={accept}
        className="hidden"
        disabled={disabled || busy}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setBusy(true);
          setErr("");
          const link = await requestLibraryUpload(id, f.type, f.size);
          if (!link.ok) {
            setErr(t[`up_${link.error}`] ?? t.up_upload);
            setBusy(false);
            return;
          }
          const { error } = await createClient().storage.from("content-media").uploadToSignedUrl(link.path, link.token, f, { contentType: f.type });
          const r = error ? null : await attachLibraryMedia(id, link.path, f.type);
          if (r?.ok) onDone(r.ref, r.url);
          else setErr(t.up_upload);
          setBusy(false);
        }}
      />
      {err && <span className="text-danger-600">{err}</span>}
    </label>
  );
}

const PICS: Record<string, number> = { "1.2": 2, "2": 1 };

export function SpeakingForm({ doc, update, disabled, id, urls, addUrl, t }: FormProps<"speaking">) {
  return (
    <div className="space-y-4">
      <Box title={t.wsGeneral}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Text label={t.fTitle} value={doc.title} onChange={(v) => update((d) => void (d.title = v))} disabled={disabled} />
          <Text label={t.fTopic} value={doc.topic} onChange={(v) => update((d) => void (d.topic = v))} disabled={disabled} />
        </div>
        <p className="text-xs text-muted">{t.sAudioNote}</p>
      </Box>
      {doc.tasks.map((task, ti) => (
        <Box key={task.part} title={`${fill(t.fPart, { n: task.part })} · 0–${task.max_mark}${task.prep_seconds ? ` · ${fill(t.fPrepSpeak, { p: task.prep_seconds, s: task.total_seconds ?? 120 })}` : ""}`}>
          {PICS[task.part] && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted">{fill(t.fPictures, { n: PICS[task.part] })}</p>
              <div className="flex flex-wrap gap-3">
                {(task.images ?? []).map((ref, i) => (
                  <div key={ref + i} className="w-48 space-y-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {urls[ref] ? <img src={urls[ref]} alt="" className="h-32 w-48 rounded-lg border border-line object-cover" /> : <div className="grid h-32 w-48 place-items-center rounded-lg bg-surface text-xs text-muted">{ref.slice(0, 30)}</div>}
                    <SmallButton danger disabled={disabled} onClick={() => update((d) => void d.tasks[ti].images!.splice(i, 1))}>
                      {t.remove}
                    </SmallButton>
                  </div>
                ))}
                {(task.images ?? []).length < PICS[task.part] && (
                  <Upload
                    id={id}
                    accept="image/jpeg,image/png,image/webp"
                    label={t.addPicture}
                    disabled={disabled}
                    t={t}
                    onDone={(ref, url) => {
                      if (url) addUrl(ref, url);
                      update((d) => void (d.tasks[ti].images = [...(d.tasks[ti].images ?? []), ref]));
                    }}
                  />
                )}
              </div>
            </div>
          )}
          {task.for_against && (
            <div className="space-y-2">
              <Text label={t.fStatement} value={task.for_against.statement} onChange={(v) => update((d) => void (d.tasks[ti].for_against!.statement = v))} disabled={disabled} />
              <div className="grid gap-3 sm:grid-cols-2">
                {(["for", "against"] as const).map((side) => (
                  <Area
                    key={side}
                    label={side === "for" ? t.fFor : t.fAgainst}
                    value={task.for_against![side].join("\n")}
                    onChange={(v) => update((d) => void (d.tasks[ti].for_against![side] = v.split("\n")))}
                    disabled={disabled}
                    rows={4}
                    hint={t.onePerLine}
                  />
                ))}
              </div>
            </div>
          )}
          {task.questions.map((q, qi) => (
            <div key={qi} className="grid gap-2 sm:grid-cols-[1fr_7rem]">
              <Text label={task.part === "3" ? t.fTaskLine : fill(t.fQuestion, { n: qi + 1 })} value={q.text} onChange={(v) => update((d) => void (d.tasks[ti].questions[qi].text = v))} disabled={disabled} />
              {(task.part === "1.1" || task.part === "1.2") && (
                <Pick
                  label={t.fSeconds}
                  value={String(q.speak_seconds ?? 30)}
                  options={["30", "45"]}
                  onChange={(v) => update((d) => void (d.tasks[ti].questions[qi].speak_seconds = Number(v)))}
                  disabled={disabled}
                />
              )}
              {(task.part === "1.1" || task.part === "1.2") && (
                <div className="flex items-center gap-2 sm:col-span-2">
                  {q.audio && urls[q.audio] && <audio controls preload="none" src={urls[q.audio]} className="h-8" />}
                  {q.audio && <SmallButton danger disabled={disabled} onClick={() => update((d) => void delete d.tasks[ti].questions[qi].audio)}>{t.removeAudio}</SmallButton>}
                  {!q.audio && <Upload id={id} accept="audio/mpeg" label={t.addAudio} disabled={disabled} t={t} onDone={(ref, url) => { if (url) addUrl(ref, url); update((d) => void (d.tasks[ti].questions[qi].audio = ref)); }} />}
                </div>
              )}
            </div>
          ))}
          {(task.part === "2" || task.part === "3") && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">{t.introAudio}:</span>
              {task.intro_audio && urls[task.intro_audio] && <audio controls preload="none" src={urls[task.intro_audio]} className="h-8" />}
              {task.intro_audio ? (
                <SmallButton danger disabled={disabled} onClick={() => update((d) => void delete d.tasks[ti].intro_audio)}>{t.removeAudio}</SmallButton>
              ) : (
                <Upload id={id} accept="audio/mpeg" label={t.addAudio} disabled={disabled} t={t} onDone={(ref, url) => { if (url) addUrl(ref, url); update((d) => void (d.tasks[ti].intro_audio = ref)); }} />
              )}
            </div>
          )}
        </Box>
      ))}
    </div>
  );
}

type ShellProps<K extends "writing" | "speaking"> = Omit<Parameters<typeof EditorShell<K>>[0], "Form" | "kind">;
export const WritingEditor = (p: ShellProps<"writing">) => <EditorShell<"writing"> {...p} kind="writing" Form={WritingForm} />;
export const SpeakingEditor = (p: ShellProps<"speaking">) => <EditorShell<"speaking"> {...p} kind="speaking" Form={SpeakingForm} />;
export type { LibraryDoc };
