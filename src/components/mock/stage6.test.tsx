import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import en from "@/i18n/dictionaries/en.json";
import { wordState, wordTarget } from "./shared";
import type { SpeakingSetView, WritingSetView } from "@/modules/exam/server";

vi.mock("@/modules/exam/actions", () => ({ finishMockSection: vi.fn(), saveMockWriting: vi.fn(), confirmRecording: vi.fn(), requestRecordingUpload: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: vi.fn() }));

const t = en.mock as unknown as Record<string, string>;
const strip = (h: string) => h.replace(/<!-- -->/g, "");

const writing: WritingSetView = {
  id: "w",
  title: "Mock 1",
  context: "You are a member of the English Club.",
  input_text: "Dear members, next month our club is moving…",
  action_points: [],
  discussion_question: "Young people today learn more from the internet than from school.",
  tasks: [
    { id: "t11", part: "1.1", instructions: "Write to your friend.", min_words: 50, max_words: 50, register: "informal", max_mark: 5 },
    { id: "t12", part: "1.2", instructions: "Write to the organiser.", min_words: 120, max_words: 150, register: "formal", max_mark: 5 },
    { id: "t2", part: "2", instructions: "Write your post.", min_words: 180, max_words: 200, register: "neutral", max_mark: 6 },
  ],
};

describe("word targets as on the official paper", () => {
  it("shows 'about 50' or a range", () => {
    expect(wordTarget(writing.tasks[0], t)).toBe("about 50 words");
    expect(wordTarget(writing.tasks[1], t)).toBe("120–150 words");
  });
  it("judges length: 'about 50' allows 40–60, ranges are strict", () => {
    expect(wordState(39, writing.tasks[0])).toBe("low");
    expect(wordState(58, writing.tasks[0])).toBe("ok");
    expect(wordState(119, writing.tasks[1])).toBe("low");
    expect(wordState(151, writing.tasks[1])).toBe("high");
  });
});

describe("Writing screen", () => {
  it("shows the input email, three tasks with word counts, saved text, and no spell checker", async () => {
    const { WritingRunner } = await import("./writing-runner");
    const html = strip(
      renderToString(
        <WritingRunner lang="en" attemptId="a" set={writing} timed deadline={new Date(Date.now() + 3_600_000).toISOString()} serverNow={Date.now()} initialTexts={{ t11: "Hi Sam, guess what" }} isLast={false} t={t} />,
      ),
    );
    expect(html).toContain("Dear members");
    expect(html).toContain("Task 1.1");
    expect(html).toContain("Task 2");
    expect(html).toContain("4 words");
    expect(html).toContain("Hi Sam, guess what");
    expect(html.toLowerCase()).toContain('spellcheck="false"');
    expect(html).toContain("Finish Writing");
  });
});

describe("Speaking screens", () => {
  const speaking: SpeakingSetView = {
    id: "s",
    title: "Mock 1",
    tasks: [
      { id: "p11", part: "1.1", together: false, questions: [{ text: "Where do you usually study?", audio_url: "/q1.mp3", speak_seconds: 30 }], images: [], for_against: null, prep_seconds: 0, recordings: [{ index: 0, seconds: 30 }], intro_audio_url: null, max_mark: 5 },
      {
        id: "p3",
        part: "3",
        together: true,
        questions: [{ text: "Talk about both sides.", audio_url: null, speak_seconds: 120 }],
        images: [],
        for_against: { statement: "Every young person should have a part-time job.", for: ["They earn money"], against: ["Less time for homework"] },
        prep_seconds: 60,
        recordings: [{ index: 0, seconds: 120 }],
        intro_audio_url: "/part3.mp3",
        max_mark: 6,
      },
    ],
  };
  it("waits for a tap to start (microphone and sound need it on phones); resumes after a reload", async () => {
    const { SpeakingRunner } = await import("./speaking-runner");
    const fresh = strip(renderToString(<SpeakingRunner lang="en" attemptId="a" set={speaking} deadline={null} serverNow={Date.now()} recorded={[]} t={t} />));
    expect(fresh).toContain(t.sReady);
    const resumed = strip(renderToString(<SpeakingRunner lang="en" attemptId="a" set={speaking} deadline={null} serverNow={Date.now()} recorded={["p11:0"]} t={t} />));
    expect(resumed).toContain(t.sResume);
  });
  it("Part 3 shows the statement with both sides", async () => {
    const { SpeakingMaterial } = await import("./shared");
    const html = strip(renderToString(<SpeakingMaterial task={speaking.tasks[1]} qIndex={null} t={t} />));
    expect(html).toContain("Every young person should have a part-time job.");
    expect(html).toContain("For");
    expect(html).toContain("Less time for homework");
  });
  it("the start page offers a microphone test, Start, and finishing without Speaking", async () => {
    const { SpeakingStart } = await import("./speaking-start");
    const html = strip(renderToString(<SpeakingStart startAction={async () => {}} skipAction={async () => {}} canSkip t={t} />));
    expect(html).toContain(t.sMicTest);
    expect(html).toContain(t.sStart);
    expect(html).toContain(t.sSkip);
  });
});
