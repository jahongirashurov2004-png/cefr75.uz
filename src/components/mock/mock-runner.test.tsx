import { describe, expect, it, vi } from "vitest";
import { renderToString } from "react-dom/server";
import en from "@/i18n/dictionaries/en.json";
import reading from "../../../content/reading/r1-r5-set-01.json";
import listening from "../../../content/listening/l1-l6-set-01.json";
import type { PracticeGroup } from "@/modules/practice/types";
import { MockRunner } from "./mock-runner";

vi.mock("@/modules/exam/actions", () => ({ finishMockSection: vi.fn(), registerPlay: vi.fn(), saveMockAnswers: vi.fn() }));
vi.mock("@/modules/practice/actions", () => ({ submitPractice: vi.fn() }));

type G = { exam_part: string; title: string; instructions: { en: string }; stimulus: PracticeGroup["stimulus"]; items: { number: number; task_type: string; stem?: string; options?: { key: string; text: string }[] }[] };
const toGroups = (gs: G[], skill: "reading" | "listening"): PracticeGroup[] =>
  gs.map((g) => ({
    id: g.exam_part,
    skill,
    exam_part: g.exam_part,
    level: "B1",
    title: g.title,
    instructions: g.instructions,
    stimulus: g.stimulus,
    transcript: null,
    audio_url: skill === "listening" ? "/x.mp3" : null,
    image_url: null,
    play_count: 2,
    items: g.items.map((i) => ({ id: `${g.exam_part}-${i.number}`, number: i.number, task_type: i.task_type as PracticeGroup["items"][number]["task_type"], stem: i.stem ?? null, options: i.options ?? null })),
  }));

const render = (skill: "reading" | "listening", groups: PracticeGroup[], timed: boolean, isLast: boolean) =>
  renderToString(
    <MockRunner
      lang="en"
      attemptId="a"
      skill={skill}
      sectionLabel={skill === "listening" ? "Listening" : "Reading"}
      timed={timed}
      deadline={timed ? new Date(Date.now() + 45 * 60_000).toISOString() : null}
      serverNow={Date.now()}
      groups={groups}
      initialAnswers={{ "R1-1": "brain" }}
      plays={{ L1: 1 }}
      isLast={isLast}
      t={en.mock as unknown as Record<string, string>}
      pt={en.practice}
    />,
  );

describe("mock runner", () => {
  it("Listening: six part tabs, the first part's questions, audio twice with plays counted on the server", () => {
    const html = render("listening", toGroups(listening.groups as G[], "listening"), true, false);
    for (let n = 1; n <= 6; n++) expect(html).toContain(`Part ${n}`);
    expect(html).toContain("You will hear each recording twice");
    expect(html.replace(/<!-- -->/g, "")).toContain("Plays left: 1"); // one of two plays already used
    expect(html).toContain("Finish Listening");
  });
  it("Reading, last section, untimed: saved answers come back, finish ends the exam", () => {
    const html = render("reading", toGroups(reading.groups as G[], "reading"), false, true);
    expect(html).toContain("No time limit");
    expect(html).toContain('value="brain"');
    expect(html).toContain("Finish the exam");
    expect(html).toContain("1 of 6 answered");
  });
});
