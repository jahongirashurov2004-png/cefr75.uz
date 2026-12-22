"use client";

import { useActionState, useEffect, useRef } from "react";
import { Alert, Button, Field, Input, Select } from "@/components/ui";
import type { FormState } from "@/modules/auth/actions";
import { addStudentToGroup, createGroup } from "@/modules/teacher/actions";
import { changeRole, inviteTeacher } from "@/modules/admin/actions";
import { createAssignment } from "@/modules/assignments/actions";
import { postAnnouncement } from "@/modules/announcements/actions";

type Msgs = Record<string, unknown>;
/** Text lookup: only string entries are used (dictionaries also contain nested objects). */
const str = (m: Msgs, key: string) => (typeof m[key] === "string" ? (m[key] as string) : "");
const msg = (m: Msgs, key?: string) => (key ? str(m, key) || str(m, "genericError") : undefined);

function useResetOnSuccess(state: FormState) {
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) ref.current?.reset();
  }, [state]);
  return ref;
}

export function CreateGroupForm({ lang, m }: { lang: string; m: Msgs }) {
  const [state, action, pending] = useActionState<FormState, FormData>(createGroup, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-[1fr_160px_auto] sm:items-end">
      <input type="hidden" name="lang" value={lang} />
      <Field label={str(m, "groupName")} htmlFor="name">
        <Input id="name" name="name" required maxLength={80} />
      </Field>
      <Field label={str(m, "level")} htmlFor="level">
        <Select id="level" name="level" defaultValue="">
          <option value="">{str(m, "anyLevel")}</option>
          {["A1", "A2", "B1", "B2", "C1"].map((l) => (
            <option key={l}>{l}</option>
          ))}
        </Select>
      </Field>
      <Button type="submit" disabled={pending}>
        {str(m, "create")}
      </Button>
      {state?.error && (
        <div className="sm:col-span-3">
          <Alert tone="error">{msg(m, state.error)}</Alert>
        </div>
      )}
    </form>
  );
}

export function AddStudentForm({ lang, groupId, m }: { lang: string; groupId: string; m: Msgs }) {
  const [state, action, pending] = useActionState<FormState, FormData>(addStudentToGroup, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="space-y-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="groupId" value={groupId} />
      <div className="flex gap-2">
        <Input name="email" type="email" required placeholder={str(m, "studentEmail")} aria-label={str(m, "studentEmail")} />
        <Button type="submit" variant="secondary" disabled={pending}>
          {str(m, "add")}
        </Button>
      </div>
      {state?.ok && <Alert tone="success">{str(m, "added")}</Alert>}
      {state?.error && <Alert tone="error">{msg(m, state.error)}</Alert>}
    </form>
  );
}

export function ChangeRoleForm({ lang, userId, current, roles, m }: { lang: string; userId: string; current: string; roles: Record<string, string>; m: Msgs }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeRole, undefined);
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="lang" value={lang} />
      <input type="hidden" name="userId" value={userId} />
      <Select name="role" defaultValue={current} aria-label={str(m, "changeRole")} className="w-auto py-1.5">
        {["student", "teacher", "school_admin", "platform_admin"].map((r) => (
          <option key={r} value={r}>
            {roles[r]}
          </option>
        ))}
      </Select>
      <Button type="submit" variant="secondary" disabled={pending} className="py-1.5">
        {str(m, "apply")}
      </Button>
      {state?.ok && <span className="text-xs text-mint-600">{str(m, "roleChanged")}</span>}
      {state?.error && <span className="text-xs text-danger-600">{msg(m, state.error)}</span>}
    </form>
  );
}

export function InviteTeacherForm({ lang, m }: { lang: string; m: Msgs }) {
  const [state, action, pending] = useActionState<FormState, FormData>(inviteTeacher, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <input type="hidden" name="lang" value={lang} />
      <Field label={str(m, "fullName")} htmlFor="inv-name">
        <Input id="inv-name" name="fullName" required />
      </Field>
      <Field label={str(m, "email")} htmlFor="inv-email">
        <Input id="inv-email" name="email" type="email" required />
      </Field>
      <Button type="submit" disabled={pending}>
        {str(m, "invite")}
      </Button>
      {(state?.ok || state?.error) && (
        <div className="sm:col-span-3">
          {state.ok ? <Alert tone="success">{str(m, "invited")}</Alert> : <Alert tone="error">{msg(m, state.error)}</Alert>}
        </div>
      )}
    </form>
  );
}

export function CreateAssignmentForm({
  lang,
  m,
  groups,
  sets,
}: {
  lang: string;
  m: Msgs;
  groups: { id: string; name: string }[];
  sets: { id: string; label: string; skill: string }[];
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createAssignment, undefined);
  const kinds = [...new Set(sets.map((x) => x.skill))];
  const today = new Date().toISOString().slice(0, 10);
  return (
    <form action={action} className="grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="lang" value={lang} />
      <Field label={str(m, "group")} htmlFor="groupId">
        <Select id="groupId" name="groupId" required defaultValue="">
          <option value="" disabled>{str(m, "choose")}</option>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
        </Select>
      </Field>
      <Field label={str(m, "set")} htmlFor="choice">
        <Select id="choice" name="choice" required defaultValue="">
          <option value="" disabled>{str(m, "choose")}</option>
          {kinds.map((skill) => (
            <optgroup key={skill} label={str(m, skill)}>
              {sets.filter((x) => x.skill === skill).map((x) => (
                <option key={x.id} value={x.id}>{x.label}</option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      <Field label={str(m, "due")} htmlFor="due">
        <Input id="due" name="due" type="date" min={today} />
      </Field>
      <Field label={str(m, "note")} htmlFor="note">
        <Input id="note" name="note" maxLength={1000} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={pending}>{str(m, "create")}</Button>
      </div>
      {state?.error && (
        <div className="sm:col-span-2">
          <Alert tone="error">{msg(m, state.error)}</Alert>
        </div>
      )}
    </form>
  );
}

export function AnnouncementForm({ lang, m, groups, canPostToAll }: { lang: string; m: Msgs; groups: { id: string; name: string }[]; canPostToAll: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(postAnnouncement, undefined);
  const ref = useResetOnSuccess(state);
  return (
    <form ref={ref} action={action} className="grid gap-3">
      <input type="hidden" name="lang" value={lang} />
      <Field label={str(m, "to")} htmlFor="target">
        <Select id="target" name="target" required defaultValue={groups[0]?.id ?? "all"}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>{g.name}</option>
          ))}
          {canPostToAll && <option value="all">{str(m, "everyone")}</option>}
        </Select>
      </Field>
      <Field label={str(m, "heading")} htmlFor="title">
        <Input id="title" name="title" required maxLength={150} />
      </Field>
      <Field label={str(m, "body")} htmlFor="body">
        <textarea
          id="body"
          name="body"
          required
          maxLength={3000}
          rows={4}
          className="w-full rounded-xl border border-line bg-white px-3 py-2 text-[15px] outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
        />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{str(m, "post")}</Button>
        {state?.ok && <span className="text-sm text-mint-600">{str(m, "posted")}</span>}
      </div>
      {state?.error && <Alert tone="error">{msg(m, state.error)}</Alert>}
    </form>
  );
}
