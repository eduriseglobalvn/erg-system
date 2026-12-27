import { expect, test, vi } from "vitest";

import { exportTeacherIcs } from "./teacher-ics-export";

const { load } = vi.hoisted(() => ({ load: vi.fn() }));
vi.mock("../../api/teaching-calendar-api", () => ({ loadLmsMyTeachingCalendar: load }));

test("asks for a range the server accepts: at most 42 days, both ends counted (#535)", async () => {
  load.mockRejectedValue(new Error("stop here"));
  await exportTeacherIcs("tenant");
  const { from, to } = load.mock.calls[0][0];
  expect((Date.parse(to) - Date.parse(from)) / 86_400_000 + 1).toBe(42);
});
