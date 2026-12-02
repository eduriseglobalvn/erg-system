import type { NotificationPreferenceResponse } from "../api/notification-types";

export type TeacherNotificationTopic = "inbox" | "submissions" | "late" | "overdue" | "support" | "discussion";
export type TeacherNotificationPreset = "all" | "important" | "inbox";
export type TeacherNotificationState = Record<TeacherNotificationTopic, boolean>;

// Event types come from the backend publishers (LmsNotificationEventPublisher, campaigns).
export const TEACHER_NOTIFICATION_TOPICS: ReadonlyArray<{
  description: string;
  eventTypes: readonly string[];
  key: TeacherNotificationTopic;
  label: string;
}> = [
  { key: "inbox", label: "Hộp thư", description: "Câu hỏi riêng của học sinh và thông báo từ nhà trường.", eventTypes: ["QUESTION_ASKED", "QUESTION_FOLLOW_UP", "CAMPAIGN"] },
  { key: "submissions", label: "Học sinh nộp bài", description: "Mọi lượt nộp bài, kể cả nộp trễ.", eventTypes: ["ATTEMPT_SUBMITTED"] },
  { key: "late", label: "Nộp bài trễ hạn", description: "Chỉ các lượt nộp sau hạn.", eventTypes: ["ATTEMPT_SUBMITTED_LATE"] },
  { key: "overdue", label: "Hết hạn còn học sinh chưa nộp", description: "Một lần cho mỗi bài khi đã qua hạn.", eventTypes: ["ASSIGNMENT_DEADLINE_PASSED"] },
  { key: "support", label: "Học sinh cần hỗ trợ (điểm thấp)", description: "Khi học sinh làm bài đạt điểm thấp.", eventTypes: ["SUPPORT_NEEDED_LOW_SCORE"] },
  { key: "discussion", label: "Thảo luận / câu hỏi của học sinh", description: "Trả lời mới trong thảo luận lớp.", eventTypes: ["DISCUSSION_REPLY"] },
];

export const TEACHER_NOTIFICATION_PRESETS: ReadonlyArray<{ key: TeacherNotificationPreset; label: string; topics: readonly TeacherNotificationTopic[] }> = [
  { key: "all", label: "Nhận tất cả", topics: TEACHER_NOTIFICATION_TOPICS.map((topic) => topic.key) },
  { key: "important", label: "Chỉ việc quan trọng", topics: ["late", "overdue", "inbox"] },
  { key: "inbox", label: "Chỉ hộp thư", topics: ["inbox"] },
];

/** Push state per topic; an event type without a stored row is on (the backend default). */
export function teacherNotificationState(preferences: readonly NotificationPreferenceResponse[]): TeacherNotificationState {
  const pushOff = new Set(preferences.filter((item) => item.pushEnabled === false).map((item) => item.eventType));
  const state = Object.fromEntries(
    TEACHER_NOTIFICATION_TOPICS.map((topic) => [topic.key, topic.eventTypes.every((type) => !pushOff.has(type))]),
  ) as TeacherNotificationState;
  // Late hand-ins are a separate event type, so "every submission" already includes them.
  return { ...state, late: state.late || state.submissions };
}

export function activeTeacherNotificationPreset(state: TeacherNotificationState): TeacherNotificationPreset | null {
  const preset = TEACHER_NOTIFICATION_PRESETS.find(({ topics }) =>
    TEACHER_NOTIFICATION_TOPICS.every(({ key }) => state[key] === topics.includes(key)),
  );
  return preset?.key ?? null;
}

export function presetChanges(preset: TeacherNotificationPreset): Partial<TeacherNotificationState> {
  const topics = TEACHER_NOTIFICATION_PRESETS.find((item) => item.key === preset)?.topics ?? [];
  return Object.fromEntries(TEACHER_NOTIFICATION_TOPICS.map(({ key }) => [key, topics.includes(key)]));
}

export function topicChanges(topic: TeacherNotificationTopic, enabled: boolean): Partial<TeacherNotificationState> {
  return topic === "submissions" && enabled ? { submissions: true, late: true } : { [topic]: enabled };
}

/** The full preference list with push switched per change; other channels and event types stay as stored. */
export function applyTeacherNotificationChanges(
  preferences: readonly NotificationPreferenceResponse[],
  changes: Partial<TeacherNotificationState>,
): NotificationPreferenceResponse[] {
  const byType = new Map(preferences.map((item) => [item.eventType, item]));
  for (const topic of TEACHER_NOTIFICATION_TOPICS) {
    const enabled = changes[topic.key];
    if (enabled === undefined) continue;
    for (const eventType of topic.eventTypes) {
      const stored = byType.get(eventType);
      byType.set(eventType, stored
        ? { ...stored, pushEnabled: enabled }
        : { eventType, pushEnabled: enabled, inboxEnabled: true, emailEnabled: false });
    }
  }
  return [...byType.values()];
}
