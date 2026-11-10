import { afterEach, expect, test } from "vitest";

import { contentAuthPortal } from "@/lib/api-client/portal";

afterEach(() => window.history.replaceState({}, "", "/"));

test("teacher pages call content APIs with their LMS session, everything else with LCMS", () => {
  window.history.replaceState({}, "", "/teacher/homework/question-bank");
  expect(contentAuthPortal()).toBe("lms");
  window.history.replaceState({}, "", "/admin/content/questions");
  expect(contentAuthPortal()).toBe("lcms");
});
