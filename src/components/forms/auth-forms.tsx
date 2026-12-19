"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { Alert, Button, Field, Input } from "@/components/ui";
import {
  confirmGuardian,
  login,
  requestPasswordReset,
  resendGuardianRequest,
  signup,
  updatePassword,
  type FormState,
} from "@/modules/auth/actions";

/** Text the forms need, passed from the server dictionary. */
import type { Dictionary } from "@/i18n/get-dictionary";
export type AuthText = { common: Dictionary["common"]; auth: Dictionary["auth"] };

function errorText(t: AuthText, key?: string) {
  if (!key) return undefined;
  const errors = t.auth.errors as Record<string, string>;
  const common = t.common as Record<string, string>;
  return errors[key] ?? common[key] ?? t.common.genericError;
}

export function LoginForm({ lang, t, linkExpired }: { lang: string; t: AuthText; linkExpired?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(login, undefined);
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {linkExpired && <Alert tone="error">{t.common.genericError}</Alert>}
      {state?.error && <Alert tone="error">{errorText(t, state.error)}</Alert>}
      <Field label={t.common.email} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t.common.password} htmlFor="password">
        <Input id="password" name="password" type="password" autoComplete="current-password" required />
      </Field>
      <div className="flex justify-end">
        <Link href={`/${lang}/forgot-password`} className="text-sm font-medium text-brand-700 hover:underline">
          {t.auth.forgot}
        </Link>
      </div>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "…" : t.common.login}
      </Button>
    </form>
  );
}

export function SignupForm({ lang, t, inviteRequired = false, invite = "" }: { lang: string; t: AuthText; inviteRequired?: boolean; invite?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(signup, undefined);
  const [birthYear, setBirthYear] = useState("");
  const year = Number(birthYear);
  const under16 = year > 1900 && new Date().getFullYear() - year < 16;

  if (state?.ok) {
    return (
      <div className="space-y-3">
        <h2 className="text-lg font-semibold">{t.auth.checkEmailTitle}</h2>
        <Alert tone="success">{t.auth.checkEmailText.replace("{email}", state.info?.email ?? "")}</Alert>
        {state.info?.guardian && <Alert tone="info">{t.auth.checkEmailGuardian}</Alert>}
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {state?.error && <Alert tone="error">{errorText(t, state.error)}</Alert>}
      <Field label={t.common.fullName} htmlFor="fullName">
        <Input id="fullName" name="fullName" autoComplete="name" required maxLength={120} />
      </Field>
      <Field label={t.common.email} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Field label={t.common.password} htmlFor="password" hint={t.auth.passwordHint}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Field label={t.auth.birthYear} htmlFor="birthYear" hint={t.auth.birthYearHint}>
        <Input
          id="birthYear"
          name="birthYear"
          type="number"
          inputMode="numeric"
          min={1926}
          max={new Date().getFullYear() - 6}
          required
          value={birthYear}
          onChange={(e) => setBirthYear(e.target.value)}
        />
      </Field>
      {under16 && (
        <Field label={t.auth.guardianEmail} htmlFor="guardianEmail" hint={t.auth.guardianEmailHint}>
          <Input id="guardianEmail" name="guardianEmail" type="email" required />
        </Field>
      )}
      {inviteRequired && (
        <Field label={t.auth.inviteCode} htmlFor="inviteCode" hint={t.auth.inviteHint}>
          <Input
            id="inviteCode"
            name="inviteCode"
            required
            defaultValue={invite}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            maxLength={20}
            className="uppercase tracking-widest"
          />
        </Field>
      )}
      <label className="flex items-start gap-3 text-sm text-ink">
        <input type="checkbox" name="consent" required className="mt-1 h-4 w-4 rounded border-line accent-brand-600" />
        <span>
          {t.auth.consentStart}{" "}
          <a href={`/${lang}/privacy`} target="_blank" className="font-medium text-brand-700 underline">{t.auth.privacyLink}</a>{" "}
          {t.auth.consentAnd}{" "}
          <a href={`/${lang}/terms`} target="_blank" className="font-medium text-brand-700 underline">{t.auth.termsLink}</a>
          {t.auth.consentEnd}
        </span>
      </label>
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "…" : t.common.signup}
      </Button>
    </form>
  );
}

export function ForgotPasswordForm({ lang, t }: { lang: string; t: AuthText }) {
  const [state, action, pending] = useActionState<FormState, FormData>(requestPasswordReset, undefined);
  if (state?.ok) return <Alert tone="success">{t.auth.linkSent}</Alert>;
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {state?.error && <Alert tone="error">{errorText(t, state.error)}</Alert>}
      <Field label={t.common.email} htmlFor="email">
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {t.auth.sendLink}
      </Button>
    </form>
  );
}

export function ResetPasswordForm({ lang, t }: { lang: string; t: AuthText }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updatePassword, undefined);
  if (state?.ok)
    return (
      <div className="space-y-4">
        <Alert tone="success">{t.auth.passwordUpdated}</Alert>
        <Link href={`/${lang}/dashboard`} className="text-sm font-semibold text-brand-700 hover:underline">
          {t.common.dashboard} →
        </Link>
      </div>
    );
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {state?.error && <Alert tone="error">{errorText(t, state.error)}</Alert>}
      <Field label={t.auth.newPassword} htmlFor="password" hint={t.auth.passwordHint}>
        <Input id="password" name="password" type="password" autoComplete="new-password" minLength={8} required />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">
        {t.common.save}
      </Button>
    </form>
  );
}

export function ResendGuardianForm({
  lang,
  t,
  labels,
}: {
  lang: string;
  t: AuthText;
  labels: { resend: string; resent: string; changeGuardian: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(resendGuardianRequest, undefined);
  return (
    <form action={action} className="space-y-3" noValidate>
      <input type="hidden" name="lang" value={lang} />
      {state?.ok && <Alert tone="success">{labels.resent}</Alert>}
      {state?.error && <Alert tone="error">{errorText(t, state.error)}</Alert>}
      <Field label={labels.changeGuardian} htmlFor="guardianEmail">
        <Input id="guardianEmail" name="guardianEmail" type="email" />
      </Field>
      <Button type="submit" variant="secondary" disabled={pending}>
        {labels.resend}
      </Button>
    </form>
  );
}

export function GuardianConfirmForm({
  token,
  labels,
}: {
  token: string;
  labels: { confirm: string; success: string; invalid: string };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(confirmGuardian, undefined);
  if (state?.ok) return <Alert tone="success">{labels.success}</Alert>;
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="token" value={token} />
      {state?.error && <Alert tone="error">{labels.invalid}</Alert>}
      <Button type="submit" disabled={pending}>
        {labels.confirm}
      </Button>
    </form>
  );
}
