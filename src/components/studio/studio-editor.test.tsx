import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import en from "@/i18n/dictionaries/en.json";
import { PARTS, blankSet } from "@/modules/studio/templates";
import { validateSet } from "@/modules/studio/validate";
import { StudioEditor, type StudioText } from "./studio-editor";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("@/modules/studio/actions", () => Object.fromEntries(["archiveSet", "attachMedia", "deleteSet", "publishSet", "requestUpload", "returnSet", "saveSet", "submitForReview"].map((n) => [n, Object.assign(vi.fn(), { bind: () => vi.fn() })])));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));

const t = en.studio as unknown as StudioText;

describe("studio editor renders every part", () => {
  it.each(PARTS)("%s", (part) => {
    const set = blankSet(part);
    const html = renderToString(
      <StudioEditor lang="en" id="x" initial={set} status="draft" reviewNote={null} canEdit admin={false} media={{ audio: null, image: null }} partName={part} t={t} />,
    );
    // every question has its card, and the live checks list the problems of an empty set
    for (const item of set.items) expect(html).toContain(`Question ${item.number}`);
    const problems = validateSet(set, { media: { audio: false, image: false } });
    expect(html).toContain(`To fix before submitting (${problems.length})`);
    if (part.startsWith("L")) expect(html).toContain("Audio file");
    if (part === "L4") expect(html).toContain("Map image");
  });

  it("is read-only for a published set the user cannot edit", () => {
    const html = renderToString(
      <StudioEditor lang="en" id="x" initial={blankSet("R1")} status="published" reviewNote={null} canEdit={false} admin={false} media={{ audio: null, image: null }} partName="R1" t={t} />,
    );
    expect(html).toContain("Only an admin can change it");
    expect(html).toMatch(/<fieldset[^>]*disabled/);
    expect(html).not.toContain(">Save<");
  });
});
