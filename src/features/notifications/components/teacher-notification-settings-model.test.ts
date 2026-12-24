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
  it("treats event types without a stored row as on, except hand-ins", () => {
    const { submissions, ...others } = teacherNotificationState([]);
    expect(submissions).toBe(false);
    expect(Object.values(others).every(Boolean)).toBe(true);
    expect(activeTeacherNotificationPreset({ submissions, ...others })).toBe("all");
  });

  it("hand-ins are on only once switched on, and presets leave them alone", () => {
    const saved = applyTeacherNotificationChanges([], topicChanges("submissions", true));
    expect(saved).toEqual([{ eventType: "ATTEMPT_SUBMITTED", pushEnabled: true, inboxEnabled: true, emailEnabled: false }]);
    expect(teacherNotificationState(saved).submissions).toBe(true);
    expect(teacherNotificationState(applyTeacherNotificationChanges(saved, presetChanges("inbox"))).submissions).toBe(true);
    expect(activeTeacherNotificationPreset(teacherNotificationState(saved))).toBe("all");
  });

  it("a topic is off when any of its event types is muted", () => {
    expect(teacherNotificationState([off("QUESTION_FOLLOW_UP")]).inbox).toBe(false);
  });

  it("late hand-ins are their own switch", () => {
    expect(teacherNotificationState([off("ATTEMPT_SUBMITTED_LATE")]).late).toBe(false);
    expect(teacherNotificationState([off("ATTEMPT_SUBMITTED")]).late).toBe(true);
    expect(topicChanges("late", true)).toEqual({ late: true });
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
      // the topic also covers mentions, which had no stored row yet
      { eventType: "DISCUSSION_MENTION", pushEnabled: false, inboxEnabled: true, emailEnabled: false },
    ]);
  });
});
