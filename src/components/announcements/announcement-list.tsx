import type { Announcement } from "@/modules/announcements/queries";
import { Badge } from "@/components/ui";

/** Server-rendered list of announcements (newest first). */
export function AnnouncementList({ items, lang, t, actions }: { items: Announcement[]; lang: string; t: Record<string, string>; actions?: (a: Announcement) => React.ReactNode }) {
  const date = new Intl.DateTimeFormat(lang === "uz" ? "uz-Latn" : lang, { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tashkent" });
  return (
    <ul className="divide-y divide-line">
      {items.map((a) => (
        <li key={a.id} className="py-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{a.title}</h3>
            {a.isNew && <Badge tone="violet">{t.isNew}</Badge>}
            <span className="ml-auto text-xs text-muted">{date.format(new Date(a.created_at))}</span>
          </div>
          <p className="mt-1 whitespace-pre-line text-sm">{a.body}</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-xs text-muted">{[a.author_name, a.group_name ?? t.platform].filter(Boolean).join(" · ")}</p>
            {actions?.(a)}
          </div>
        </li>
      ))}
    </ul>
  );
}
