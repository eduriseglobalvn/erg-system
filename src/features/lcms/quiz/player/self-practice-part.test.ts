import { describe, expect, it } from "vitest";
import type { QuizPackage } from "@/domain/quiz/types";
import { selfPracticePartOf, selfPracticeSessionKey } from "./player-shell-session";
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
