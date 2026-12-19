"use client";

import { useEffect } from "react";
import { markAnnouncementsRead } from "@/modules/announcements/actions";

/** Clears the "new" marks once the user has seen their announcements (the marks stay visible on this view). */
export function MarkAnnouncementsRead({ when }: { when: boolean }) {
  useEffect(() => {
    if (when) void markAnnouncementsRead();
  }, [when]);
  return null;
}
