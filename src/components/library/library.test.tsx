import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import en from "@/i18n/dictionaries/en.json";
import uz from "@/i18n/dictionaries/uz.json";

vi.mock("@/modules/library/actions", () => ({ saveLibraryItem: vi.fn(), submitLibraryItem: vi.fn(), publishLibraryItem: vi.fn(), returnLibraryItem: vi.fn(), archiveLibraryItem: vi.fn(), requestLibraryUpload: vi.fn(), attachLibraryMedia: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));
const strip = (h: string) => h.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");
const t = { ...(en.library as unknown as Record<string, string>), ...(en.marking as unknown as Record<string, string>) };
const common = { id: "x", status: "draft" as const, canEdit: true, admin: false, own: true, reviewNote: "Please add one more example.", problems: ["task 1.1: instructions or word range"], urls: {}, deleteAction: async () => {}, t };

describe("library editors", () => {
  it("Writing: input email with word count, three tasks; author sees Send for review and the reviewer's note", async () => {
    const { WritingEditor } = await import("./forms-ws");
    const doc = JSON.parse(readFileSync("content/writing/practice-01-park.json", "utf8"));
    const html = strip(renderToString(<WritingEditor {...common} initial={doc} />));
    expect(html).toContain("Navoi Street");
    expect(html).toMatch(/\d+ words \(official/);
    for (const p of ["Task 1.1", "Task 1.2", "Task 2"]) expect(html).toContain(p);
    expect(html).toContain(t.submit);
    expect(html).toContain("Please add one more example.");
    expect(html).toContain(t.problemsTitle);
    expect(html).not.toContain(`>${t.publish}<`);
  });
  it("Speaking: four parts, picture slots, for/against; the admin sees Publish", async () => {
    const { SpeakingEditor } = await import("./forms-ws");
    const doc = JSON.parse(readFileSync("content/speaking/practice-02-cities.json", "utf8"));
    doc.tasks[1].images = [];
    const html = strip(renderToString(<SpeakingEditor {...common} admin own={false} initial={doc} />));
    expect(html).toContain("Part 3");
    expect(html).toContain(t.addPicture);
    expect(html).toContain("Public transport in cities should be free for everyone.");
    expect(html).toContain(`>${t.publish}<`);
  });
  it("Grammar: explanation in three languages and all questions with their answers (editor only)", async () => {
    const { GrammarEditor } = await import("./forms-gv");
    const doc = JSON.parse(readFileSync("content/grammar/06-passive-voice.json", "utf8"));
    const html = strip(renderToString(<GrammarEditor {...common} initial={doc} t={{ ...(uz.library as unknown as Record<string, string>), ...(uz.marking as unknown as Record<string, string>) }} />));
    expect(html).toContain("Majhul nisbatdagi gapda");
    expect(html).toContain("is made");
    expect(html).toContain("Mini-test savollari (6)");
  });
  it("Word list: a table of words and paste from a spreadsheet; read-only when published", async () => {
    const { VocabEditor } = await import("./forms-gv");
    const doc = JSON.parse(readFileSync("content/vocab/health.json", "utf8"));
    const html = strip(renderToString(<VocabEditor {...common} status="published" canEdit={false} initial={doc} />));
    expect(html).toContain('value="obesity"');
    expect(html).toContain(t.pasteRows);
    expect(html).toContain(t.readOnly);
  });
});
