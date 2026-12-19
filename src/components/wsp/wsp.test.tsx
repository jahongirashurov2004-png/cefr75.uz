import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import { readFileSync } from "node:fs";
import en from "@/i18n/dictionaries/en.json";
import type { SpeakingSetView, WritingSetView } from "@/modules/exam/server";
import type { SpeakingSetFile, WritingSetFile } from "@/modules/content-import/ws-validate";

vi.mock("@/modules/wsp/actions", () => ({ savePracticeWriting: vi.fn(), submitPractice: vi.fn(), requestPracticeUpload: vi.fn(), confirmPracticeRecording: vi.fn(), startPractice: vi.fn(), deletePractice: vi.fn() }));
vi.mock("@/modules/exam/actions", () => ({ finishMockSection: vi.fn(), confirmRecording: vi.fn(), requestRecordingUpload: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));
const t = { ...(en.mock as unknown as Record<string, string>), ...(en.wsp as unknown as Record<string, string>) };
const strip = (h: string) => h.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'");

const wf = JSON.parse(readFileSync("content/writing/practice-01-park.json", "utf8")) as WritingSetFile;
const writing: WritingSetView = { id: "w", title: wf.title, context: wf.context, input_text: wf.input_text, action_points: wf.action_points, discussion_question: wf.discussion_question, tasks: wf.tasks.map((x) => ({ ...x, id: `t${x.part}` })) as WritingSetView["tasks"] };
const sf = JSON.parse(readFileSync("content/speaking/practice-02-cities.json", "utf8")) as SpeakingSetFile;
const speaking: SpeakingSetView = {
  id: "s",
  title: sf.title,
  tasks: sf.tasks.map((x) => {
    const together = x.part === "2" || x.part === "3";
    return {
      id: `p${x.part}`,
      part: x.part,
      together,
      questions: x.questions.map((q) => ({ text: q.text, audio_url: null, speak_seconds: q.speak_seconds ?? 30 })),
      images: (x.images ?? []).map((i) => `${sf.media_dir}${i}`),
      for_against: x.for_against ?? null,
      prep_seconds: x.prep_seconds,
      recordings: together ? [{ index: 0, seconds: x.total_seconds ?? 120 }] : x.questions.map((q, i) => ({ index: i, seconds: q.speak_seconds ?? 30 })),
      intro_audio_url: null,
      max_mark: x.max_mark,
    };
  }),
};

describe("Writing practice", () => {
  it("only the chosen task, the input email, a checklist and the send button", async () => {
    const { WritingPractice } = await import("./writing-practice");
    const html = strip(renderToString(<WritingPractice lang="en" id="p" set={writing} parts={["1.2"]} initialTexts={{}} t={t} />));
    expect(html).toContain("Task 1.2");
    expect(html).not.toContain("Task 1.1");
    expect(html).toContain("Navoi Street");
    expect(html).toContain(t.checklistTitle);
    expect(html).toContain(t.send);
    expect(html).toContain("Start a 15-minute timer");
  });
});

describe("Speaking practice", () => {
  it("shows each chosen question with Record, the pictures, and preparation for Part 2", async () => {
    const { SpeakingPractice } = await import("./speaking-practice");
    const html = strip(renderToString(<SpeakingPractice lang="en" id="p" set={speaking} parts={["1.2", "2"]} saved={{ "p1.2:0": { url: "/a.webm", seconds: 40 } }} t={t} />));
    expect(html).toContain("Where would you prefer to live, and why?");
    expect(html).toContain("/media/speaking/practice-02/city.jpg");
    expect(html).toContain("Prepare (60 s)");
    expect(html).toContain("Saved answers: 1 of 4");
    expect(html).toContain(t.recordAgain);
    expect(html).not.toContain("Tell me about your hometown.");
  });
});
