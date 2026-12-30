import type { ReactNode } from "react";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";

import type { ClassroomSnapshot } from "@/domain/school/classroom-types";
import { loadLmsStudentGroups } from "@/features/lms/api/lms-assignment-command-api";
import { loadLmsClassRosters } from "@/features/lms/api/lms-class-rosters-api";
import { useGroupTargeting } from "@/features/lms/components/assign-homework-controller/use-group-targeting";
import { buildAssignmentRecipientInput } from "@/features/lms/components/assign-homework-recipient";

vi.mock("@/features/lms/api/lms-assignment-command-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/lms/api/lms-assignment-command-api")>()),
  loadLmsStudentGroups: vi.fn().mockResolvedValue({
    tenantId: "tenant-a",
    groups: [
      // Made under "Tất cả lớp": no class of its own, members from two classes.
      { id: "g-hsg", name: "Đội tuyển thử", classId: null, studentIds: ["st-1", "st-3"], studentCount: 2 },
      { id: "g-one", name: "Nhóm một lớp", classId: "class-x", studentIds: ["st-1", "st-2"], studentCount: 2 },
    ],
  }),
}));

vi.mock("@/features/lms/api/lms-class-rosters-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/lms/api/lms-class-rosters-api")>();
  const rosters: Record<string, { name: string; students: string[][] }> = {
    "class-x": { name: "Lớp X", students: [["st-1", "Học Sinh Một"], ["st-2", "Học Sinh Hai"]] },
    "class-y": { name: "Lớp Y", students: [["st-3", "Học Sinh Ba"]] },
  };
  return {
    ...actual,
    loadLmsClassRosters: vi.fn(async (classIds: string[]) => classIds.map((classId) => ({
      classInfo: { id: classId, name: rosters[classId].name, grade: "9", schoolId: "school-a" },
      students: { items: rosters[classId].students.map(([id, fullName]) => ({ id, fullName, status: "ACTIVE" })) },
    }))),
  };
});

const classes = [
  { id: "class-x", className: "Lớp X", schoolId: "school-a", schoolName: "Trường A", gradeLabel: "Khối 9" },
  { id: "class-y", className: "Lớp Y", schoolId: "school-a", schoolName: "Trường A", gradeLabel: "Khối 9" },
] as ClassroomSnapshot[];

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

describe("useGroupTargeting cross-class groups", () => {
  it("lists every group without a class filter, marks cross-class ones and previews members of other classes", async () => {
    const { result } = renderHook(
      () => useGroupTargeting({ apiBacked: true, targetType: "group", classes, fallbackStudents: [] }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.activeAssignmentGroups.find((group) => group.id === "g-hsg")?.crossClass).toBe(true));
    expect(vi.mocked(loadLmsStudentGroups).mock.calls[0][0]).toMatchObject({ classId: undefined });
    // One request for every class, never one per class (#642).
    expect(vi.mocked(loadLmsClassRosters).mock.calls.map(([classIds, includeProgress]) => [classIds, includeProgress])).toEqual([[["class-x", "class-y"], true]]);
    expect(result.current.activeAssignmentGroups.map((group) => group.id)).toEqual(["g-hsg", "g-one"]);
    expect(result.current.activeAssignmentGroups.find((group) => group.id === "g-one")?.crossClass).toBe(false);

    act(() => result.current.openAssignmentGroupPreview("g-hsg"));
    expect(result.current.previewAssignmentGroupStudents.map((student) => [student.name, student.className])).toEqual([
      ["Học Sinh Một", "Lớp X"],
      ["Học Sinh Ba", "Lớp Y"],
    ]);
  });

  it("sends picked members of a cross-class group as students with no class", () => {
    const recipient = buildAssignmentRecipientInput({
      assignmentClassId: "class-x",
      assignmentGroups: [{ id: "g-hsg", name: "Đội tuyển thử", color: "", source: "", studentIds: ["st-1", "st-3"] }],
      gradeStudentIdsByClass: {},
      selectedAssignmentGroupIds: new Set(["g-hsg"]),
      selectedGradeClassIds: new Set(),
      selectedGradeStudentIdsByClass: {},
      selectedGroupStudentIdsByGroup: { "g-hsg": ["st-3"] },
      selectedStudentIds: new Set(),
      targetType: "group",
    });
    expect(recipient).toEqual({ recipientMode: "students", studentIds: ["st-3"] });
  });
});
