import type { ReactNode } from "react";

/** Area layout for signed-in panels. The menu itself is in the header (see nav.ts). */
export function PanelShell({ children }: { roleLabel?: string; name?: string; nav?: unknown; children: ReactNode }) {
  return <section>{children}</section>;
}
