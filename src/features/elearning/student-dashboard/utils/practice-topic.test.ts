import { describe, expect, it } from "vitest";

import { practiceQuizTitle, practiceTopicLabel } from "@/features/elearning/student-dashboard/utils/practice-topic";

const topic = { title: "An toàn và bảo mật", topicName: "An toàn và bảo mật", topicNumber: 5 };

describe("practice topic", () => {
  it("reads like the name of an assignment of the topic", () => {
    expect(practiceTopicLabel(topic)).toBe("Chủ đề 5: An toàn và bảo mật");
    expect(practiceTopicLabel({ topicName: "Chủ đề 9: GS6 LV3", topicNumber: 4 })).toBe("Chủ đề 9: GS6 LV3");
    expect(practiceTopicLabel({ topicName: "An toàn và bảo mật", topicNumber: null })).toBe("An toàn và bảo mật");
    expect(practiceTopicLabel({ topicName: null, topicNumber: null })).toBe("Khác");
  });

  it("drops a quiz title that only repeats the topic", () => {
    expect(practiceQuizTitle(topic)).toBeNull();
    expect(practiceQuizTitle({ ...topic, title: " chủ đề 5: An toàn và bảo mật " })).toBeNull();
    expect(practiceQuizTitle({ title: "GS6 LV3", topicName: "Chủ đề 9: GS6 LV3", topicNumber: 9 })).toBeNull();
    expect(practiceQuizTitle({ ...topic, title: "Mật khẩu mạnh" })).toBe("Mật khẩu mạnh");
    expect(practiceQuizTitle({ ...topic, title: null })).toBe("Bài ôn");
  });
});
