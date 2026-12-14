import { describe, expect, it } from "vitest";
import type { QuizPackage } from "@/domain/quiz/types";
import { isSelfPracticePartKey, isStaleSelfPracticeSession, selfPracticePartOf, selfPracticeSessionKey } from "./player-shell-session";
import { pickPackageQuestions } from "./use-player-runtime";

describe("self-practice part", () => {
  it("reads the part back from the session key", () => {
    expect(selfPracticePartOf(selfPracticeSessionKey("qz1", 2), "qz1")).toBe(2);
    expect(selfPracticePartOf("qz1", "qz1")).toBe(0);
    expect(selfPracticePartOf("asg1", "qz1")).toBeUndefined();
  });

  it("keeps only the part's questions and drops empty sections", () => {
    const quizPackage = {
      quiz: {
        sections: [
          { id: "s1", questions: [{ id: "a" }, { id: "b" }] },
          { id: "s2", questions: [{ id: "c" }] },
        ],
      },
    } as unknown as QuizPackage;
    const picked = pickPackageQuestions(quizPackage, ["b"]);
    expect(picked.quiz.sections.map((section) => section.questions.map((question) => question.id))).toEqual([["b"]]);
  });
});

describe("self-practice session reuse (BUG-106)", () => {
  const now = new Date("2026-12-14T03:00:00Z"); // 10:00 in Vietnam
  const part = { assignmentId: selfPracticeSessionKey("qz1", 2), quizId: "qz1", status: "submitted" as const, updatedAt: "2026-12-14T02:00:00Z" };

  it("treats whole-quiz and part keys as self-practice, assignments not", () => {
    expect(isSelfPracticePartKey("qz1", "qz1")).toBe(true);
    expect(isSelfPracticePartKey(selfPracticeSessionKey("qz1", 1), "qz1")).toBe(true);
    expect(isSelfPracticePartKey("asg1", "qz1")).toBe(false);
  });

  it("drops a part handed in on an earlier Vietnam day", () => {
    expect(isStaleSelfPracticeSession({ ...part, submittedAt: "2026-12-13T16:30:00Z" }, now)).toBe(true); // 23:30 the day before
    expect(isStaleSelfPracticeSession({ ...part, submittedAt: "2026-12-13T17:30:00Z" }, now)).toBe(false); // 00:30 today
  });

  it("keeps unsubmitted parts and assignment sessions", () => {
    expect(isStaleSelfPracticeSession({ ...part, status: "in_progress", submittedAt: "2026-12-01T00:00:00Z" }, now)).toBe(false);
    expect(isStaleSelfPracticeSession({ ...part, assignmentId: "asg1", submittedAt: "2026-12-01T00:00:00Z" }, now)).toBe(false);
  });
});
