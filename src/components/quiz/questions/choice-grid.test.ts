import { describe, expect, it } from "vitest";

import { choiceGridSx, SHORT_CHOICE_CHARS } from "@/components/quiz/questions/single-choice-question";
import type { Question } from "@/domain/quiz/types";

const question = (labels: string[], extra: Partial<Question> = {}) =>
  ({ choices: labels.map((label, index) => ({ id: String(index), label, correct: index === 0 })), ...extra }) as Question;

describe("choiceGridSx", () => {
  it("puts short text options two per row on a wide screen", () => {
    expect(choiceGridSx(question(["12", "15", "18", "21"])).gridTemplateColumns.md).toBe("repeat(2, minmax(0, 1fr))");
  });

  it("keeps one column when any option is long, has an image, or sits next to the question image", () => {
    expect(choiceGridSx(question(["ngắn", "x".repeat(SHORT_CHOICE_CHARS + 1)])).gridTemplateColumns.md).toBe("1fr");
    expect(choiceGridSx({ ...question(["a", "b"]), choices: [{ id: "a", label: "a", correct: true, image: { url: "/a.png" } }] } as Question).gridTemplateColumns.md).toBe("1fr");
    expect(choiceGridSx(question(["a", "b"], { contentImage: { url: "/q.png" } } as Partial<Question>)).gridTemplateColumns.md).toBe("1fr");
  });
});
