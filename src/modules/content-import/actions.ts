"use server";

import { revalidatePath } from "next/cache";
import { getSessionProfile } from "@/modules/auth/session";
import { importLearningContent, type ImportReport } from "./import";

/** Platform admin only: load the reviewed grammar and vocabulary content into the database. */
export async function runContentImport(lang: string): Promise<ImportReport | { error: string }> {
  const profile = await getSessionProfile();
  if (!profile || profile.role !== "platform_admin" || profile.status !== "active") return { error: "forbidden" };
  const report = await importLearningContent(profile.id);
  revalidatePath(`/${lang}/grammar`);
  revalidatePath(`/${lang}/vocabulary`);
  return report;
}
