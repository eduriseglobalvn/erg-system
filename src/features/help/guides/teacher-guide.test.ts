import { describe, expect, it } from "vitest";

import teacherGuide from "./teacher-guide";

describe("teacher guide", () => {
  it("sends a forgotten check-in to leave or business trip, not to an explanation", () => {
    const steps = teacherGuide.chapters.find((chapter) => chapter.id === "cham-cong")?.steps ?? [];
    const text = steps.map((step) => `${step.text} ${step.note ?? ""}`).join(" ");
    expect(text).toMatch(/quên chấm vào[^.]*không giải trình được[^.]*nghỉ phép[^.]*công tác/i);
  });
});
