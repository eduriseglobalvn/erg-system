import { describe, expect, it } from "vitest";

import { questionKindLabel } from "@/components/quiz/player-web-frame";
import type { GameSource } from "@/features/games/game-types";
import { buildCreateRoomBody, clampDuration, DEFAULT_SETTINGS, kindCounts, latestSources, combineSources, sortByTopic, validateSettings } from "@/features/games/teacher/room-settings";

const source = (over: Partial<GameSource> = {}): GameSource => ({
  quizVersionId: "v2", quizId: "q1", title: "Bài 4", versionNumber: 2, publishedAt: "2026-11-18T00:00:00Z",
  questionCount: 24, playableCount: 22, filteredCount: 2, filteredByKind: { essay: 1, likert_scale: 1 }, ...over,
});
const ready = { ...DEFAULT_SETTINGS, classId: "c1" };

describe("room settings", () => {
  it("builds the create-room body with the attacks of ERG Hack on and off everywhere else", () => {
    const body = buildCreateRoomBody({ ...ready, durationMinutes: 8, showSolution: false, questionOrder: "WRONG_FIRST" }, [source(), source({ quizId: "q2", quizVersionId: "v9" })], "CLIMB");
    expect(body).toEqual({
      gameType: "CLIMB", quizVersionId: "v2", quizVersionIds: ["v2", "v9"], classId: "c1", durationMinutes: 8, questionSet: "ALL",
      rules: { allowHack: false, emergencyPatch: false, showLeaderboard: true, showSolution: false, allowLateJoin: true, questionOrder: "WRONG_FIRST" },
    });
    expect(buildCreateRoomBody(ready, [source()], "HACK").rules).toMatchObject({ allowHack: true, emergencyPatch: false });
  });

  it("validates class, source, playable questions and the 5-30 minute range", () => {
    expect(validateSettings(ready, source())).toBeNull();
    expect(validateSettings(ready, undefined)).toMatch(/bài tập/);
    expect(validateSettings({ ...ready, classId: "" }, source())).toMatch(/lớp/);
    expect(validateSettings(ready, source({ playableCount: 0 }))).toMatch(/không có câu/);
    expect(validateSettings({ ...ready, durationMinutes: 4 }, source())).toMatch(/5 đến 30/);
    expect(validateSettings({ ...ready, durationMinutes: 31 }, source())).toMatch(/5 đến 30/);
    expect(validateSettings({ ...ready, durationMinutes: 12.5 }, source())).toMatch(/5 đến 30/);
  });

  it("sends the class-wrong question set and blocks it while the class has no wrong question", () => {
    const wrong = { ...ready, questionSet: "CLASS_WRONG" as const };
    expect(buildCreateRoomBody(wrong, [source({ classWrongCount: 6 })], "HACK").questionSet).toBe("CLASS_WRONG");
    expect(validateSettings(wrong, source({ classWrongCount: 6 }))).toBeNull();
    expect(validateSettings(wrong, source({ classWrongCount: 0 }))).toMatch(/chưa có câu hay sai/);
    expect(validateSettings(wrong, source())).toMatch(/chưa có câu hay sai/);
  });

  it("adds up the picked lessons", () => {
    expect(combineSources([])).toBeUndefined();
    const all = combineSources([source({ playableByKind: { true_false: 2 } }), source({ quizId: "q2", playableCount: 3, classWrongCount: 1, playableByKind: { true_false: 3 } })]);
    expect(all).toMatchObject({ title: "Bài 4 (+1 bài)", playableCount: 25, questionCount: 48, classWrongCount: 1, playableByKind: { true_false: 5 } });
  });

  it("orders lessons by topic number, the ones without a topic last", () => {
    const lessons = ["none", "t10", "t2"].map((quizId) => source({ quizId }));
    const topics = new Map([["t10", "Chủ đề 10: An toàn"], ["t2", "Chủ đề 2: Công dân số"]]);
    expect(sortByTopic(lessons, topics).map((s) => s.quizId)).toEqual(["t2", "t10", "none"]);
  });

  it("clamps the duration stepper", () => {
    expect([clampDuration(1), clampDuration(8), clampDuration(99), clampDuration(Number.NaN)]).toEqual([5, 8, 30, 5]);
  });

  it("picks the newest version of a quiz and names the kinds as the homework player does", () => {
    const newest = latestSources([source({ versionNumber: 1, quizVersionId: "v1" }), source(), source({ quizId: "other", title: "Bài 10" })]);
    expect(newest.map((s) => [s.title, s.quizVersionId])).toEqual([["Bài 4", "v2"], ["Bài 10", "v2"]]);
    expect(kindCounts({ true_false: 1, single_choice: 4, essay: 0 })).toEqual([{ label: questionKindLabel("single_choice"), count: 4 }, { label: questionKindLabel("true_false"), count: 1 }]);
    expect(kindCounts(undefined)).toEqual([]);
  });
});
