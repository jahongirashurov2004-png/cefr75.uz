"use client";

import { useActionState } from "react";
import { createInvite } from "@/modules/invites/actions";
import type { FormState } from "@/modules/auth/actions";
import { Alert, Button, Field, Input } from "@/components/ui";

export function CreateInviteForm({ lang, t, origin }: { lang: string; t: Record<string, string>; origin: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createInvite, undefined);
  const link = state?.info?.code ? `${origin}/${lang}/signup?invite=${state.info.code}` : "";
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="lang" value={lang} />
      <Field label={t.inviteNote} htmlFor="note" hint={t.inviteNoteHint}>
        <Input id="note" name="note" maxLength={200} />
      </Field>
      <Field label={t.inviteCodeLabel} htmlFor="code" hint={t.inviteCodeHint}>
        <Input id="code" name="code" maxLength={16} className="uppercase tracking-widest" />
      </Field>
      <Field label={t.inviteUses} htmlFor="maxUses">
        <Input id="maxUses" name="maxUses" type="number" min={1} max={500} defaultValue={30} required />
      </Field>
      <Field label={t.inviteDays} htmlFor="days" hint={t.inviteDaysHint}>
        <Input id="days" name="days" type="number" min={0} max={365} defaultValue={30} />
      </Field>
      <div className="sm:col-span-2 space-y-3">
        {state?.error && <Alert tone="error">{t[`error_${state.error}`] ?? t.error_generic}</Alert>}
        {link && (
          <Alert tone="success">
            {t.inviteCreated} <strong className="tracking-widest">{state?.info?.code}</strong>
            <br />
            <span className="break-all text-xs">{link}</span>
          </Alert>
        )}
        <Button type="submit" disabled={pending}>{pending ? "…" : t.inviteCreate}</Button>
      </div>
    </form>
  );
}
