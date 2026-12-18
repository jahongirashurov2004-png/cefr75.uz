import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Messaging, OutgoingMessage } from "./types";

/**
 * MOCK messaging: instead of sending, stores the message in the `jobs` table
 * (kind = "outbox"). A platform admin can read it at /[lang]/admin/outbox.
 * This makes flows like guardian consent testable before an email/SMS provider is chosen.
 */
class OutboxMessaging implements Messaging {
  async send(message: OutgoingMessage) {
    const admin = createAdminClient();
    const { error } = await admin.from("jobs").insert({
      kind: "outbox",
      status: "done",
      payload: message,
    });
    if (error) throw new Error(`Outbox write failed: ${error.message}`);
  }
}

export function getMessaging(): Messaging {
  switch (process.env.MESSAGING_PROVIDER ?? "mock") {
    // case "resend": return new ResendMessaging();   ← added when a provider is chosen
    // case "eskiz":  return new EskizSms();
    default:
      return new OutboxMessaging();
  }
}
