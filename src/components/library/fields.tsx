"use client";

import type { ReactNode } from "react";

/** Small form building blocks for the library editors. */
export const inputCls = "w-full rounded-lg border border-line bg-white px-2.5 py-1.5 text-sm focus:border-brand-500 focus:outline-none disabled:bg-surface";

export function Text({ label, value, onChange, disabled, placeholder, mono }: { label?: string; value: string; onChange: (v: string) => void; disabled?: boolean; placeholder?: string; mono?: boolean }) {
  const el = <input value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} placeholder={placeholder} className={`${inputCls} ${mono ? "font-mono" : ""}`} />;
  return label ? (
    <label className="block text-xs font-semibold text-muted">
      {label}
      <div className="mt-1 font-normal text-ink">{el}</div>
    </label>
  ) : (
    el
  );
}

export function Area({ label, value, onChange, disabled, rows = 3, hint }: { label?: string; value: string; onChange: (v: string) => void; disabled?: boolean; rows?: number; hint?: string }) {
  return (
    <label className="block text-xs font-semibold text-muted">
      {label}
      <textarea value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} rows={rows} className={`${inputCls} mt-1 font-normal text-ink`} />
      {hint && <span className="mt-0.5 block font-normal">{hint}</span>}
    </label>
  );
}

export function Num({ label, value, onChange, disabled, min = 0, max = 999 }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; min?: number; max?: number }) {
  return (
    <label className="block text-xs font-semibold text-muted">
      {label}
      <input type="number" value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} disabled={disabled} className={`${inputCls} mt-1 w-24 font-normal text-ink`} />
    </label>
  );
}

export function Pick({ label, value, options, onChange, disabled }: { label: string; value: string; options: readonly string[] | { v: string; l: string }[]; onChange: (v: string) => void; disabled?: boolean }) {
  const opts = (options as (string | { v: string; l: string })[]).map((o) => (typeof o === "string" ? { v: o, l: o } : o));
  return (
    <label className="block text-xs font-semibold text-muted">
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} className={`${inputCls} mt-1 font-normal text-ink`}>
        {opts.map((o) => (
          <option key={o.v} value={o.v}>
            {o.l}
          </option>
        ))}
      </select>
    </label>
  );
}

type M3 = { en?: string; uz?: string; ru?: string };
/** The same text in English, Uzbek and Russian. */
export function Multi({ label, value, onChange, disabled, area }: { label: string; value: M3 | undefined; onChange: (v: M3) => void; disabled?: boolean; area?: boolean }) {
  const v = value ?? {};
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-xs font-semibold text-muted">{label}</legend>
      {(["en", "uz", "ru"] as const).map((l) => (
        <div key={l} className="flex items-start gap-2">
          <span className="mt-1.5 w-7 shrink-0 text-[11px] font-bold uppercase text-violet-500">{l}</span>
          {area ? (
            <textarea value={v[l] ?? ""} onChange={(e) => onChange({ ...v, [l]: e.target.value })} disabled={disabled} rows={3} className={inputCls} />
          ) : (
            <input value={v[l] ?? ""} onChange={(e) => onChange({ ...v, [l]: e.target.value })} disabled={disabled} className={inputCls} />
          )}
        </div>
      ))}
    </fieldset>
  );
}

/** A list of lines (one item per line). */
export function Lines({ label, value, onChange, disabled, hint, rows = 3 }: { label: string; value: string[] | undefined; onChange: (v: string[]) => void; disabled?: boolean; hint?: string; rows?: number }) {
  return <Area label={label} value={(value ?? []).join("\n")} onChange={(t) => onChange(t.split("\n"))} disabled={disabled} rows={rows} hint={hint} />;
}

export function Box({ title, children, actions }: { title: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="space-y-3 rounded-card border border-line bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold">{title}</h3>
        {actions}
      </div>
      {children}
    </section>
  );
}

export function SmallButton({ onClick, children, danger, disabled }: { onClick: () => void; children: ReactNode; danger?: boolean; disabled?: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className={`rounded-lg border px-2.5 py-1 text-xs font-semibold disabled:opacity-40 ${danger ? "border-danger-50 text-danger-600 hover:bg-danger-50" : "border-line hover:bg-brand-50"}`}>
      {children}
    </button>
  );
}
