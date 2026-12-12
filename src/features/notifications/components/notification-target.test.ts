import { describe, expect, it } from "vitest";

import { notificationWorkspaceOfPortal, resolveNotificationTarget } from "./notification-target";

const note = (patch: Partial<Parameters<typeof resolveNotificationTarget>[0]> = {}) => ({ data: {}, sourceType: "general", ...patch });

describe("resolveNotificationTarget", () => {
  it("uses a relative in-app actionUrl and refuses ones that leave the app", () => {
    expect(resolveNotificationTarget(note({ actionUrl: "/teacher/class-log?tab=teacher" }), "teacher")).toBe("/teacher/class-log?tab=teacher");
    expect(resolveNotificationTarget(note({ actionUrl: "//evil.example" }), "teacher")).toBeNull();
    expect(resolveNotificationTarget(note({ actionUrl: "https://evil.example" }), "teacher")).toBeNull();
    expect(resolveNotificationTarget(note({ actionUrl: "/\\evil.example" }), "teacher")).toBeNull();
  });

  it("sends a teacher from a hand-in or a deadline to that assignment's progress", () => {
    const attempt = note({ sourceType: "attempt", sourceId: "att-1", data: { assignmentId: "a 1", attemptId: "att-1", studentId: "s1" } });
    expect(resolveNotificationTarget(attempt, "teacher")).toBe("/teacher/homework/progress?assignmentId=a%201");
    expect(resolveNotificationTarget(note({ sourceType: "assignment", sourceId: "a2" }), "teacher")).toBe("/teacher/homework/progress?assignmentId=a2");
    const withClass = note({ sourceType: "attempt", sourceId: "att-2", data: { assignmentId: "a3", classId: "c 9" } });
    expect(resolveNotificationTarget(withClass, "teacher")).toBe("/teacher/homework/progress?assignmentId=a3&classId=c%209");
  });

  it("sends a student from an assignment notice to the assignments tab", () => {
    expect(resolveNotificationTarget(note({ sourceType: "assignment", sourceId: "a2", data: { assignmentId: "a2" } }), "student")).toBe("/student?tab=assignments");
  });

  it("has no target for other sources, missing ids or other workspaces", () => {
    expect(resolveNotificationTarget(note({ sourceType: "campaign", sourceId: "c1" }), "teacher")).toBeNull();
    expect(resolveNotificationTarget(note({ sourceType: "attempt", sourceId: "att-1" }), "teacher")).toBeNull();
    expect(resolveNotificationTarget(note({ sourceType: "attempt", data: { assignmentId: "a1" } }), "admin")).toBeNull();
    expect(resolveNotificationTarget(note({ sourceType: "assignment", sourceId: "a1" }), undefined)).toBeNull();
  });
});

describe("notificationWorkspaceOfPortal", () => {
  it("maps the session portals", () => {
    expect([notificationWorkspaceOfPortal("lcms"), notificationWorkspaceOfPortal("lms"), notificationWorkspaceOfPortal("elearning"), notificationWorkspaceOfPortal("crm")]).toEqual(["admin", "teacher", "student", undefined]);
  });
});
