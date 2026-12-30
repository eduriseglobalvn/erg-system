import { expect, test } from "vitest";

import { mapNotificationItem } from "../api/notification-mappers";
import { groupBySender } from "./inbox-groups";

const chat = (id: string, title: string, readAt?: string) => mapNotificationItem({ id, title, eventType: "CHAT_MESSAGE", sourceType: "chat_conversation", readAt });

test("support messages of one person share a line at the place of the newest; other messages stay apart", () => {
  const groups = groupBySender([
    chat("1", "Phong"),
    mapNotificationItem({ id: "2", title: "Lịch nghỉ lễ" }),
    chat("3", "Tiên"),
    chat("4", "Phong", "2026-12-25T01:00:00Z"),
    mapNotificationItem({ id: "5", title: "Lịch nghỉ lễ" }),
  ]);
  expect(groups.map((group) => group.items.map((item) => item.id))).toEqual([["1", "4"], ["2"], ["3"], ["5"]]);
  expect(groups.map((group) => group.unread)).toEqual([1, 1, 1, 1]);
});
