import type { Dictionary } from "@/i18n/get-dictionary";
import type { Role } from "@/modules/auth/session";

export type NavItem = { href: string; label: string };

/** The main menu for each role, shown in the header on every page. */
export function navFor(role: Role, lang: string, dict: Dictionary): NavItem[] {
  const n = dict.nav;
  const at = (p: string) => `/${lang}/${p}`;
  switch (role) {
    case "platform_admin":
      return [
        { href: at("admin"), label: n.overview },
        { href: at("admin/users"), label: n.users },
        { href: at("teacher/groups"), label: n.groups },
        { href: at("teacher/assignments"), label: n.assignments },
        { href: at("teacher/marking"), label: n.marking },
        { href: at("teacher/announcements"), label: n.announcements },
        { href: at("studio"), label: n.studio },
        { href: at("admin/outbox"), label: n.outbox },
      ];
    case "school_admin":
      return [
        { href: at("school"), label: n.overview },
        { href: at("teacher/groups"), label: n.groups },
      ];
    case "teacher":
      return [
        { href: at("teacher"), label: n.overview },
        { href: at("teacher/groups"), label: n.groups },
        { href: at("teacher/assignments"), label: n.assignments },
        { href: at("teacher/marking"), label: n.marking },
        { href: at("teacher/announcements"), label: n.announcements },
        { href: at("studio"), label: n.studio },
      ];
    default:
      return [
        { href: at("student"), label: n.overview },
        { href: at("practice/reading"), label: n.reading },
        { href: at("practice/listening"), label: n.listening },
        { href: at("practice/writing"), label: n.writing },
        { href: at("practice/speaking"), label: n.speaking },
        { href: at("grammar"), label: n.grammar },
        { href: at("vocabulary"), label: n.vocabulary },
        { href: at("mock"), label: n.mock },
      ];
  }
}

/** The item for the current page: the longest menu link that the path starts with (whole path segments only). */
export function activeHref(items: NavItem[], pathname: string): string | null {
  let best: string | null = null;
  for (const { href } of items) {
    if ((pathname === href || pathname.startsWith(href + "/")) && (!best || href.length > best.length)) best = href;
  }
  return best;
}
