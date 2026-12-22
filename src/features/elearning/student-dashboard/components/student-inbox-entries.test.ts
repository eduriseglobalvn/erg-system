import { expect, it } from "vitest";

import { threadTitle } from "./student-inbox-entries";

it.each([["male", "Thầy An"], ["FEMALE", "Cô An"], [null, "Thầy/Cô An"], ["other", "Thầy/Cô An"]])("calls a teacher of gender %s \"%s\"", (teacherGender, name) => {
  const thread = { questionIndex: 2, status: "ANSWERED", teacherGender, teacherName: "An" } as Parameters<typeof threadTitle>[0];
  expect(threadTitle(thread)).toBe(`${name} đã trả lời câu 2`);
});
