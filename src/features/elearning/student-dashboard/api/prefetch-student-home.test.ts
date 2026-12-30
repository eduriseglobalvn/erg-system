import { beforeEach, expect, it, vi } from "vitest";

import { appQueryClient } from "@/lib/query-client";
import { prefetchStudentHome } from "./prefetch-student-home";

const { session } = vi.hoisted(() => ({ session: vi.fn() }));
vi.mock("@/platform/auth/api/elearning-viewer-session", async (original) => ({ ...(await original<object>()), getCurrentElearningViewerSession: session }));
const prefetch = vi.spyOn(appQueryClient, "prefetchQuery").mockResolvedValue();

beforeEach(() => prefetch.mockClear());

it("asks for the first screen of a signed-in student", () => {
  session.mockReturnValue({ id: "s1", viewerKind: "student" });
  prefetchStudentHome();
  expect(prefetch).toHaveBeenCalledTimes(4);
});

it("asks for nothing for a guest or a teacher's preview", () => {
  session.mockReturnValue(null);
  prefetchStudentHome();
  session.mockReturnValue({ id: "t1", viewerKind: "teacher" });
  prefetchStudentHome();
  expect(prefetch).not.toHaveBeenCalled();
});
