import Link from "next/link";
import type { ReactNode } from "react";
import { Badge } from "@/components/ui";

export function PanelShell({
  roleLabel,
  name,
  nav,
  children,
}: {
  roleLabel: string;
  name: string;
  nav: { href: string; label: string }[];
  children: ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="space-y-4">
        <div className="rounded-card border border-line bg-white p-4">
          <p className="truncate font-semibold">{name}</p>
          <div className="mt-1.5">
            <Badge tone="violet">{roleLabel}</Badge>
          </div>
        </div>
        {nav.length > 1 && (
          <nav className="flex gap-1 overflow-x-auto rounded-card border border-line bg-white p-2 lg:flex-col">
            {nav.map((n) => (
              <Link key={n.href} href={n.href} className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-medium text-ink hover:bg-brand-50">
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </aside>
      <section>{children}</section>
    </div>
  );
}
