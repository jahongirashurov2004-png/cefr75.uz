"use client";
import { createBrowserClient } from "@supabase/ssr";

/** Browser client (the logged-in user). Used only to send studio uploads to a one-time signed URL. */
export function createClient() {
  return createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
}
