import { describe, expect, test } from "vitest";

import { buildAvailableSubjects } from "./build-available-subjects";

const quiz = (id: string, status: string) =>
  ({ id, title: id, status, subjectId: "s", subjectLabel: "IC3", levelId: "l", levelLabel: "Level 1", topicLabels: ["T"], kind: "train", questionIds: [] }) as never;

describe("buildAvailableSubjects", () => {
  test("offers only published quizzes, since a draft has no version to assign", () => {
    const [subject] = buildAvailableSubjects([quiz("pub", "ready"), quiz("draft", "draft")]);
    expect(subject.levels[0].topics[0].items.map((item) => item.id)).toEqual(["pub"]);
  });

  test("offers nothing rather than sample quizzes when none is published", () => {
    expect(buildAvailableSubjects([quiz("draft", "draft")])).toEqual([]);
    expect(buildAvailableSubjects(undefined)).toEqual([]);
  });

  test("shows the real question count, never a made-up one", () => {
    const counted = { ...(quiz("pub", "ready") as object), questionCount: 3 } as never;
    expect(buildAvailableSubjects([counted])[0].levels[0].topics[0].items[0].questionCount).toBe(3);
    expect(buildAvailableSubjects([quiz("empty", "ready")])[0].levels[0].topics[0].items[0].questionCount).toBe(0);
  });

  test("puts off-curriculum packages in their own last section, grouped by label, whatever subject the mapper gave them", () => {
    const off = (id: string, collectionLabel?: string) => ({ ...(quiz(id, "ready") as object), offCurriculum: true, collectionLabel }) as never;
    const subjects = buildAvailableSubjects([off("ic3-a", "IC3"), quiz("kct", "ready"), off("loose"), off("ic3-b", "IC3")]);

    expect(subjects.map((subject) => subject.label)).toEqual(["IC3", "Bài tập ngoài KCT"]);
    expect(subjects[0].levels[0].topics[0].items.map((item) => item.id)).toEqual(["kct"]);
    const section = subjects[1];
    expect(section.id).toBe("off-kct");
    expect(section.levels.map((level) => [level.label, level.topics.flatMap((topic) => topic.items.map((item) => item.id))])).toEqual([
      ["IC3", ["ic3-a", "ic3-b"]],
      ["Khác", ["loose"]],
    ]);
    // Never the curriculum level id, so a class's level does not auto-pick this section.
    expect(section.levels.every((level) => level.id !== "l")).toBe(true);
  });
});
