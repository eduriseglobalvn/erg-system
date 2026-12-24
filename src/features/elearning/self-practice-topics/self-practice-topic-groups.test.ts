import { describe, expect, it } from "vitest";
import type { SelfPracticeTopic } from "./api/self-practice-topics-api";
import { filterSelfPracticeTopics, groupSelfPracticeTopics, visibleCount } from "./self-practice-topic-groups";

const topic = (topicId: string, subjectId: string, levelId: string, visible = true): SelfPracticeTopic => ({
  levelId, levelName: `M ${levelId}`, partCount: 1, questionCount: 10, subjectId, subjectName: `S ${subjectId}`, topicId, topicName: topicId, visible,
});

describe("groupSelfPracticeTopics", () => {
  it("groups topics by subject then module, keeping backend order", () => {
    const groups = groupSelfPracticeTopics([topic("t1", "a", "m1"), topic("t2", "b", "m3"), topic("t3", "a", "m2", false), topic("t4", "a", "m1")]);
    expect(groups.map((group) => group.id)).toEqual(["a", "b"]);
    expect(groups[0].modules.map((module) => [module.id, module.topics.map((item) => item.topicId)])).toEqual([["m1", ["t1", "t4"]], ["m2", ["t3"]]]);
    expect(groups[0].topics).toHaveLength(3);
    expect(visibleCount(groups[0].topics)).toBe(2);
  });
});

describe("filterSelfPracticeTopics", () => {
  it("keeps topics whose name contains the search, ignoring case; an empty search keeps all", () => {
    const all = [topic("Phần mềm", "a", "m1"), topic("Internet", "a", "m1")];
    expect(filterSelfPracticeTopics(all, " phần ").map((item) => item.topicId)).toEqual(["Phần mềm"]);
    expect(filterSelfPracticeTopics(all, "  ")).toHaveLength(2);
  });
});
