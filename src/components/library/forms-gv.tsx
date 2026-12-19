"use client";

import { useState } from "react";
import type { GrammarExerciseFile } from "@/modules/grammar/validate";
import { parsePasted, type VocabWordFile } from "@/modules/library/types";
import { Area, Box, Lines, Multi, Num, Pick, SmallButton, Text, inputCls } from "./fields";
import { EditorShell, type FormProps } from "./editor-shell";

const fill = (tpl: string, v: Record<string, string | number>) => tpl.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const m3 = () => ({ en: "", uz: "", ru: "" });

// ------------------------------------------------------------------------------------------- Grammar
function ExerciseList({ list, onChange, disabled, t, title }: { list: GrammarExerciseFile[]; onChange: (fn: (l: GrammarExerciseFile[]) => void) => void; disabled: boolean; t: Record<string, string>; title: string }) {
  return (
    <Box
      title={`${title} (${list.length})`}
      actions={
        <SmallButton disabled={disabled} onClick={() => onChange((l) => void l.push({ kind: "choose", prompt: "", options: ["", ""], answers: [""], explanation: m3() }))}>
          + {t.addQuestion}
        </SmallButton>
      }
    >
      {list.map((e, i) => (
        <div key={i} className="space-y-2 rounded-xl border border-line p-3">
          <div className="flex flex-wrap items-end gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-50 text-sm font-bold text-brand-700">{i + 1}</span>
            <div className="w-56">
              <Pick
                label={t.fKind}
                value={e.kind}
                options={[
                  { v: "choose", l: t.kind_choose },
                  { v: "gap", l: t.kind_gap },
                  { v: "error", l: t.kind_error },
                  { v: "order", l: t.kind_order },
                ]}
                onChange={(v) => onChange((l) => void (l[i].kind = v as GrammarExerciseFile["kind"]))}
                disabled={disabled}
              />
            </div>
            <span className="ml-auto flex gap-1">
              <SmallButton disabled={disabled || i === 0} onClick={() => onChange((l) => void l.splice(i - 1, 0, ...l.splice(i, 1)))}>↑</SmallButton>
              <SmallButton danger disabled={disabled} onClick={() => onChange((l) => void l.splice(i, 1))}>
                {t.remove}
              </SmallButton>
            </span>
          </div>
          <Text label={e.kind === "order" ? t.fInstructionShort : t.fPrompt} value={e.prompt} onChange={(v) => onChange((l) => void (l[i].prompt = v))} disabled={disabled} placeholder={t[`ph_${e.kind}`]} />
          {(e.kind === "choose" || e.kind === "order") && (
            <Lines label={e.kind === "order" ? t.fTiles : t.fOptions} value={e.options} onChange={(v) => onChange((l) => void (l[i].options = v))} disabled={disabled} hint={t.onePerLine} rows={e.kind === "order" ? 4 : 3} />
          )}
          {e.kind === "gap" && <Text label={t.fHint} value={e.hint ?? ""} onChange={(v) => onChange((l) => void (l[i].hint = v || undefined))} disabled={disabled} placeholder="go" />}
          <Lines label={t[`fAnswers_${e.kind}`]} value={e.answers} onChange={(v) => onChange((l) => void (l[i].answers = v))} disabled={disabled} hint={t.onePerLine} rows={2} />
          <Multi label={t.fExplanation} value={e.explanation} onChange={(v) => onChange((l) => void (l[i].explanation = v))} disabled={disabled} />
        </div>
      ))}
    </Box>
  );
}

export function GrammarForm({ doc, update, disabled, t }: FormProps<"grammar">) {
  return (
    <div className="space-y-4">
      <Box title={t.wsGeneral}>
        <div className="grid gap-3 sm:grid-cols-[1fr_8rem_8rem]">
          <Text label={t.fSlug} value={doc.slug} onChange={(v) => update((d) => void (d.slug = v.toLowerCase().replace(/[^a-z0-9-]/g, "-")))} disabled={disabled} mono />
          <Pick label={t.fLevel} value={doc.level} options={["A2", "B1", "B2", "C1"]} onChange={(v) => update((d) => void (d.level = v))} disabled={disabled} />
          <Num label={t.fPosition} value={doc.position} onChange={(v) => update((d) => void (d.position = v))} disabled={disabled} min={1} />
        </div>
        <p className="text-xs text-muted">{t.fSlugHint}</p>
        <Multi label={t.fTitle} value={doc.title} onChange={(v) => update((d) => void (d.title = v))} disabled={disabled} />
        <Multi label={t.fExplanationLong} value={doc.explanation} onChange={(v) => update((d) => void (d.explanation = v))} disabled={disabled} area />
      </Box>

      <Box title={`${t.fRules} (${doc.rules.length})`} actions={<SmallButton disabled={disabled} onClick={() => update((d) => void d.rules.push({ title: m3(), form: "", use: m3() }))}>+ {t.add}</SmallButton>}>
        {doc.rules.map((r, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line p-3">
            <Multi label={t.fRuleTitle} value={r.title} onChange={(v) => update((d) => void (d.rules[i].title = v))} disabled={disabled} />
            <Text label={t.fForm} value={r.form ?? ""} onChange={(v) => update((d) => void (d.rules[i].form = v))} disabled={disabled} mono />
            <Multi label={t.fUse} value={r.use} onChange={(v) => update((d) => void (d.rules[i].use = v))} disabled={disabled} />
            <SmallButton danger disabled={disabled} onClick={() => update((d) => void d.rules.splice(i, 1))}>{t.remove}</SmallButton>
          </div>
        ))}
      </Box>

      <Box title={`${t.fExamples} (${doc.examples.length})`} actions={<SmallButton disabled={disabled} onClick={() => update((d) => void d.examples.push({ en: "", uz: "", ru: "" }))}>+ {t.add}</SmallButton>}>
        {doc.examples.map((e, i) => (
          <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto]">
            {(["en", "uz", "ru"] as const).map((l) => (
              <input key={l} value={e[l] ?? ""} placeholder={l.toUpperCase()} disabled={disabled} onChange={(x) => update((d) => void (d.examples[i][l] = x.target.value))} className={inputCls} />
            ))}
            <SmallButton danger disabled={disabled} onClick={() => update((d) => void d.examples.splice(i, 1))}>✕</SmallButton>
          </div>
        ))}
      </Box>

      <Box title={`${t.fMistakes} (${doc.mistakes.length})`} actions={<SmallButton disabled={disabled} onClick={() => update((d) => void d.mistakes.push({ wrong: "", right: "", note: m3() }))}>+ {t.add}</SmallButton>}>
        {doc.mistakes.map((m, i) => (
          <div key={i} className="space-y-2 rounded-xl border border-line p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <Text label={`✗ ${t.fWrong}`} value={m.wrong} onChange={(v) => update((d) => void (d.mistakes[i].wrong = v))} disabled={disabled} />
              <Text label={`✓ ${t.fRight}`} value={m.right} onChange={(v) => update((d) => void (d.mistakes[i].right = v))} disabled={disabled} />
            </div>
            <Multi label={t.fNote} value={m.note} onChange={(v) => update((d) => void (d.mistakes[i].note = v))} disabled={disabled} />
            <SmallButton danger disabled={disabled} onClick={() => update((d) => void d.mistakes.splice(i, 1))}>{t.remove}</SmallButton>
          </div>
        ))}
      </Box>

      <ExerciseList title={t.fPractice} list={doc.practice} onChange={(fn) => update((d) => fn(d.practice))} disabled={disabled} t={t} />
      <ExerciseList title={t.fTest} list={doc.test} onChange={(fn) => update((d) => fn(d.test))} disabled={disabled} t={t} />
    </div>
  );
}

// ------------------------------------------------------------------------------------------- Word list
const COLS = ["word", "pos", "ipa", "level", "uz", "ru", "def", "ex"] as const;
const blankWord = (): VocabWordFile => ({ word: "", pos: "", ipa: "", level: "B1", uz: "", ru: "", def: "", ex: "", col: [] });

export function VocabForm({ doc, update, disabled, t }: FormProps<"vocab">) {
  const [paste, setPaste] = useState("");
  const [showPaste, setShowPaste] = useState(false);
  return (
    <div className="space-y-4">
      <Box title={t.wsGeneral}>
        <Multi label={t.fListName} value={doc.title} onChange={(v) => update((d) => void (d.title = v))} disabled={disabled} />
        <p className="text-xs text-muted">{fill(t.fListId, { id: doc.topic })}</p>
      </Box>
      <Box
        title={`${t.fWords} (${doc.words.length})`}
        actions={
          <span className="flex gap-1">
            <SmallButton disabled={disabled} onClick={() => setShowPaste((s) => !s)}>{t.pasteRows}</SmallButton>
            <SmallButton disabled={disabled} onClick={() => update((d) => void d.words.push(blankWord()))}>+ {t.addWord}</SmallButton>
          </span>
        }
      >
        {showPaste && (
          <div className="space-y-2 rounded-xl border border-dashed border-brand-500 bg-brand-50 p-3">
            <p className="text-xs">{t.pasteHelp}</p>
            <textarea value={paste} onChange={(e) => setPaste(e.target.value)} rows={5} className={inputCls} placeholder={"curriculum\tnoun\t/kəˈrɪkjələm/\tB2\to‘quv dasturi\tучебная программа\tthe subjects taught…\tCoding is part of the curriculum."} />
            <SmallButton
              disabled={!paste.trim()}
              onClick={() => {
                const rows = parsePasted(paste);
                update((d) => {
                  const have = new Set(d.words.map((w) => w.word.toLowerCase()));
                  d.words.push(...rows.filter((r) => !have.has(r.word.toLowerCase())));
                });
                setPaste("");
                setShowPaste(false);
              }}
            >
              {fill(t.pasteAdd, { n: parsePasted(paste).length })}
            </SmallButton>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1100px] text-sm">
            <thead className="text-left text-xs text-muted">
              <tr>
                {COLS.map((c) => (
                  <th key={c} className="px-1 py-1">{t[`col_${c}`]}</th>
                ))}
                <th className="px-1 py-1">{t.col_col}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {doc.words.map((w, i) => (
                <tr key={i} className="align-top">
                  {COLS.map((c) => (
                    <td key={c} className={`px-1 py-0.5 ${c === "def" || c === "ex" ? "w-56" : c === "level" ? "w-16" : ""}`}>
                      {c === "level" ? (
                        <select value={w.level} disabled={disabled} onChange={(e) => update((d) => void (d.words[i].level = e.target.value))} className={inputCls}>
                          {["A2", "B1", "B2", "C1"].map((l) => <option key={l}>{l}</option>)}
                        </select>
                      ) : (
                        <input value={w[c] ?? ""} disabled={disabled} onChange={(e) => update((d) => void (d.words[i][c] = e.target.value))} className={`${inputCls} ${c === "ipa" ? "font-mono" : ""}`} />
                      )}
                    </td>
                  ))}
                  <td className="px-1 py-0.5">
                    <input value={(w.col ?? []).join(", ")} disabled={disabled} onChange={(e) => update((d) => void (d.words[i].col = e.target.value.split(/,\s*/)))} className={inputCls} />
                  </td>
                  <td className="px-1 py-0.5">
                    <SmallButton danger disabled={disabled} onClick={() => update((d) => void d.words.splice(i, 1))}>✕</SmallButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Box>
    </div>
  );
}

type ShellProps<K extends "grammar" | "vocab"> = Omit<Parameters<typeof EditorShell<K>>[0], "Form" | "kind">;
export const GrammarEditor = (p: ShellProps<"grammar">) => <EditorShell<"grammar"> {...p} kind="grammar" Form={GrammarForm} />;
export const VocabEditor = (p: ShellProps<"vocab">) => <EditorShell<"vocab"> {...p} kind="vocab" Form={VocabForm} />;
export { Area };
