import { expect, test } from "vitest";

import { subjectsTaught } from "./teacher-class-subject";

const lesson = (subjectId: string, startAt: string, classId = "6a1") => ({ classId, startAt, subjectId, subjectName: subjectId.toUpperCase() });
const now = Date.parse("2026-12-30T09:00:00+07:00");

test("one teacher with two subjects in a class gets the running or last taught lesson's subject", () => {
  const lessons = [
    lesson("ic3", "2026-12-31T07:30:00+07:00"),
    lesson("tin", "2026-12-30T08:15:00+07:00"),
    lesson("ic3", "2026-12-29T07:30:00+07:00"),
    lesson("van", "2026-12-30T08:50:00+07:00", "6a2"),
  ];
  const taught = subjectsTaught(lessons, "6a1", now);
  expect(taught.current).toBe("tin");
  expect(taught.options.map((item) => item.id).sort()).toEqual(["ic3", "tin"]);
});

test("a class not taught yet takes the next lesson; no lesson leaves the choice open", () => {
  expect(subjectsTaught([lesson("ic3", "2027-01-05T07:30:00+07:00"), lesson("tin", "2027-01-04T07:30:00+07:00")], "6a1", now).current).toBe("tin");
  expect(subjectsTaught([], "6a1", now)).toEqual({ current: "", options: [] });
});
