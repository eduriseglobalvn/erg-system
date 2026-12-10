import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useAssignHomeworkSubmit } from "./use-assign-homework-submit";

describe("useAssignHomeworkSubmit", () => {
  it("gives a second successful assign from the same mounted form a new idempotency key", async () => {
    const mutateAsync = vi.fn().mockResolvedValue({ id: "asg-1" });
    const { result } = renderHook(() =>
      useAssignHomeworkSubmit({
        activeAssignmentGroups: [],
        apiBacked: true,
        assignmentClass: { id: "class-1" },
        classStudentIds: ["s1"],
        createAssignmentMutation: { mutateAsync } as never,
        endDate: "2026-12-10 23:59:59",
        gradeStudentIdsByClass: {},
        kind: "training",
        maxDurationMinutes: 0,
        onCreateAssignment: vi.fn(),
        selectedAssignmentGroupIds: new Set(),
        selectedGradeClassIds: new Set(),
        selectedGradeStudentIdsByClass: {},
        selectedGroupStudentIdsByGroup: {},
        selectedResourceIds: new Set(["quiz-1"]),
        selectedStudentIds: new Set(["s1"]),
        setIsSubmitting: vi.fn(),
        setValidationError: vi.fn(),
        startDate: "2026-12-03 08:00:00",
        subject: "Tiếng Anh",
        supplementary: false,
        targetType: "class",
        copies: 1,
        displayTitle: "Unit 1: Family",
      }),
    );
    await act(() => result.current());
    await act(() => result.current());
    const keys = mutateAsync.mock.calls.map(([input]) => (input as { idempotencyKey: string }).idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[0]).not.toBe(keys[1]);
    // No title is sent: the server names the assignment after the quiz topic.
    expect(mutateAsync.mock.calls[0]?.[0]).not.toHaveProperty("title");
    expect(mutateAsync.mock.calls[0]?.[0]).toMatchObject({ copies: 1 });
  });
});
