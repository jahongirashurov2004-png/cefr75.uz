import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/modules/auth/session";

export type Announcement = {
  id: string;
  title: string;
  body: string;
  created_at: string;
  author_name: string | null;
  group_name: string | null;
  isNew: boolean;
};

/** Announcements this user may see (own groups and platform-wide), newest first, excluding their own. */
export async function listMyAnnouncements(profile: Profile, limit = 5): Promise<Announcement[]> {
  const supabase = await createClient();
  const [{ data }, { data: unread }] = await Promise.all([
    supabase
      .from("announcements")
      .select("id, title, body, created_at, author_id, group:groups(name)")
      .neq("author_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(limit),
    supabase.from("notifications").select("payload").eq("user_id", profile.id).eq("kind", "announcement").is("read_at", null),
  ]);
  const unreadIds = new Set((unread ?? []).map((n) => (n.payload as { announcement_id?: string })?.announcement_id));
  return named(data ?? [], unreadIds);
}

/** Announcements written by this user. */
export async function listSentAnnouncements(profile: Profile): Promise<Announcement[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("announcements")
    .select("id, title, body, created_at, author_id, group:groups(name)")
    .eq("author_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(50);
  return named(data ?? [], new Set());
}

type Row = { id: string; title: string; body: string; created_at: string; author_id: string; group: unknown };

async function named(rows: Row[], unread: Set<string | undefined>): Promise<Announcement[]> {
  const ids = [...new Set(rows.map((r) => r.author_id))];
  const names: Record<string, string | null> = {};
  if (ids.length) {
    // Author names only (students cannot read every staff profile directly).
    const { data } = await createAdminClient().from("profiles").select("id, full_name").in("id", ids);
    for (const p of data ?? []) names[p.id] = p.full_name;
  }
  return rows.map((r) => {
    const g = (Array.isArray(r.group) ? r.group[0] : r.group) as { name: string } | null;
    return { id: r.id, title: r.title, body: r.body, created_at: r.created_at, author_name: names[r.author_id] ?? null, group_name: g?.name ?? null, isNew: unread.has(r.id) };
  });
}
