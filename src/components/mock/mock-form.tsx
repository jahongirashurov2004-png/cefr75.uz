"use client";

import { useActionState } from "react";
import { saveMockForm } from "@/modules/exam/form-actions";
import type { FormState } from "@/modules/auth/actions";
import { Alert, Button, Field, Input, Select } from "@/components/ui";

type SetOption = { id: string; part: string; label: string };

export function MockFormEditor({
  lang,
  t,
  sets,
  writingSets,
  speakingSets,
  initial,
}: {
  lang: string;
  t: Record<string, string>;
  sets: SetOption[];
  writingSets: { id: string; label: string }[];
  speakingSets: { id: string; label: string }[];
  initial?: { id: string; title: string; status: string; composition: Record<string, string> };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveMockForm, undefined);
  const parts = { listening: ["L1", "L2", "L3", "L4", "L5", "L6"], reading: ["R1", "R2", "R3", "R4", "R5"] };
  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="lang" value={lang} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_200px]">
        <Field label={t.mockTitle} htmlFor="title">
          <Input id="title" name="title" required maxLength={120} defaultValue={initial?.title ?? ""} />
        </Field>
        <Field label={t.status} htmlFor="status">
          <Select id="status" name="status" defaultValue={initial?.status ?? "draft"}>
            <option value="draft">{t.draft}</option>
            <option value="published">{t.published}</option>
          </Select>
        </Field>
      </div>
      {(["listening", "reading"] as const).map((skill) => (
        <fieldset key={skill} className="rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold">{t[skill]}</legend>
          <div className="grid gap-3 sm:grid-cols-2">
            {parts[skill].map((part) => (
              <Field key={part} label={part} htmlFor={part}>
                <Select id={part} name={part} defaultValue={initial?.composition[part] ?? ""}>
                  <option value="">{t.choose}</option>
                  {sets.filter((s) => s.part === part).map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </Select>
              </Field>
            ))}
          </div>
        </fieldset>
      ))}
      <fieldset className="rounded-xl border border-line p-4">
        <legend className="px-1 text-sm font-semibold">
          {t.writing} + {t.speaking}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={t.writing} htmlFor="W">
            <Select id="W" name="W" defaultValue={initial?.composition.W ?? ""}>
              <option value="">{t.choose}</option>
              {writingSets.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </Select>
          </Field>
          <Field label={t.speaking} htmlFor="S">
            <Select id="S" name="S" defaultValue={initial?.composition.S ?? ""}>
              <option value="">{t.choose}</option>
              {speakingSets.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </Select>
          </Field>
        </div>
      </fieldset>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="hide" defaultChecked={!initial} className="mt-0.5 accent-brand-600" /> {t.hide}
      </label>
      {state?.error && <Alert tone="error">{t[state.error] || t.mockSetInvalid}</Alert>}
      <Button type="submit" disabled={pending}>{t.saveMock}</Button>
    </form>
  );
}
