import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useLmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";

const route = vi.hoisted(() => ({ pathname: "/teacher" }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: route.pathname, searchStr: "" }), useNavigate: () => vi.fn() }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ actions: {}, account: { id: "t1" }, session: { permissions: ["*"] } }) }));
vi.mock("@/platform/auth/hooks/use-student-preview", () => ({ useIsStudentPreview: () => true }));
// Without an API the shell works on the built-in classes, which are empty.
vi.mock("@/features/lms/classroom/api/classroom-defaults", () => ({
  assignmentRuns: [],
  classroomSchools: [{ id: "s1", name: "Trường A" }],
  classroomSnapshots: [{ id: "c1", schoolId: "s1", className: "4A1" }, { id: "c2", schoolId: "s1", className: "5A1" }],
  defaultClassId: "",
  defaultSchoolId: "",
}));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), hasApiBase: () => false }));

const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);

describe("teacher shell: «Xem như học sinh»", () => {
  it("follows the class picked in the header", () => {
    const { result } = renderHook(() => useLmsTeacherShellController(), { wrapper });
    const entryPath = () => result.current.filteredMenuGroups.flatMap((group) => group.items).find((item) => item.id === "student-preview")?.path;

    expect(entryPath()).toBe("/student?previewClass=c1");
    act(() => result.current.handleClassChange({ target: { value: "c2" } }));
    expect(entryPath()).toBe("/student?previewClass=c2");
  });
});

describe("teacher shell: assignments of the class", () => {
  it.each([["/teacher", true], ["/teacher/reports", true], ["/teacher/timekeeping", false]])("are loaded on %s: %s", (pathname, loaded) => {
    route.pathname = pathname;
    const { result } = renderHook(() => useLmsTeacherShellController(), { wrapper });
    expect(result.current.shouldLoadHomeworkWorkspace).toBe(loaded);
  });
});
