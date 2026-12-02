import { describe, expect, it } from "vitest";

import {
  activeTeacherNotificationPreset,
  applyTeacherNotificationChanges,
  presetChanges,
  teacherNotificationState,
  topicChanges,
} from "./teacher-notification-settings-model";

const off = (eventType: string) => ({ eventType, pushEnabled: false, inboxEnabled: true, emailEnabled: false });

describe("teacher notification settings", () => {
  it("treats event types without a stored row as on", () => {
    const state = teacherNotificationState([]);
    expect(Object.values(state).every(Boolean)).toBe(true);
    expect(activeTeacherNotificationPreset(state)).toBe("all");
  });

  it("a topic is off when any of its event types is muted", () => {
    expect(teacherNotificationState([off("QUESTION_FOLLOW_UP")]).inbox).toBe(false);
  });

  it("every submission includes the late ones", () => {
    expect(teacherNotificationState([off("ATTEMPT_SUBMITTED_LATE")]).late).toBe(true);
    expect(topicChanges("submissions", true)).toEqual({ submissions: true, late: true });
    expect(topicChanges("submissions", false)).toEqual({ submissions: false });
  });

  it("the important preset keeps late, overdue and inbox", () => {
    const saved = applyTeacherNotificationChanges([], presetChanges("important"));
    const state = teacherNotificationState(saved);
    expect(state).toEqual({ inbox: true, submissions: false, late: true, overdue: true, support: false, discussion: false });
    expect(activeTeacherNotificationPreset(state)).toBe("important");
    expect(activeTeacherNotificationPreset({ ...state, support: true })).toBeNull();
  });

  it("changes only push and keeps other stored rows", () => {
    const stored = [
      { eventType: "DISCUSSION_REPLY", pushEnabled: true, inboxEnabled: false, emailEnabled: true },
      { eventType: "SCHEDULE_REMINDER", pushEnabled: false, inboxEnabled: true, emailEnabled: false },
    ];
    expect(applyTeacherNotificationChanges(stored, { discussion: false })).toEqual([
      { eventType: "DISCUSSION_REPLY", pushEnabled: false, inboxEnabled: false, emailEnabled: true },
      stored[1],
    ]);
  });
});
