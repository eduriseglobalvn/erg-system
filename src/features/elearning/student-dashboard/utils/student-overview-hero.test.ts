import { describe, expect, it } from "vitest";

import type { StudentDashboardAssignment } from "@/features/elearning/student-dashboard/types/student-dashboard-types";
import { averageOfScored, serverAverageTen } from "@/features/elearning/student-dashboard/utils/student-overview-hero";

function assignment(overrides: Partial<StudentDashboardAssignment> = {}): StudentDashboardAssignment {
  return {
    answeredCount: null,
    attempts: [],
    dueLabel: "",
    id: "a1",
    maxScore: null,
    progressRate: null,
    quizId: "q1",
    score: null,
    status: "not_started",
    statusLabel: "Chưa bắt đầu",
    title: "Kiểm tra Tin 8",
    totalQuestions: null,
    ...overrides,
  };
}

describe("the explained average", () => {
  it("averages each scored assignment's own percent", () => {
    expect(averageOfScored([
      assignment({ id: "a", score: 8, maxScore: 10 }),
      assignment({ id: "b", score: 1, maxScore: 4 }),
      assignment({ id: "c" }),
    ])).toEqual({ count: 2, percent: 53 });
    expect(averageOfScored([assignment()])).toBeNull();
  });

  it("puts the server's percent average on the 10-point scale", () => {
    expect(serverAverageTen({ averageScore: 76, completedAssignments: 63 })).toEqual({ averageTen: "7,6", count: 63 });
    expect(serverAverageTen({ averageScore: 80, completedAssignments: 2 })).toEqual({ averageTen: "8", count: 2 });
    expect(serverAverageTen({ averageScore: null, completedAssignments: 2 })).toBeNull();
    expect(serverAverageTen({ averageScore: 80, completedAssignments: 0 })).toBeNull();
  });
});
