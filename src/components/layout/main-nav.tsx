"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { activeHref, type NavItem } from "./nav";

/** Header menu row. The current section is highlighted and kept in view on small screens. */
export function MainNav({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname();
  const active = activeHref(items, pathname);
  const focus = /\/mock\/attempt\//.test(pathname);
  const ref = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);
  if (focus) return null;
  return (
    <nav data-main-nav aria-label={label} className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 [scrollbar-width:none]">
      {items.map((n) => {
        const on = n.href === active;
        return (
          <Link
            key={n.href}
            ref={on ? ref : undefined}
            href={n.href}
            aria-current={on ? "page" : undefined}
            className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-sm font-medium transition-colors ${
              on ? "bg-brand-600 text-white shadow-sm" : "text-ink hover:bg-brand-50 hover:text-brand-700"
            }`}
          >
            {n.label}
          </Link>
        );
      })}
    </nav>
  );
}
