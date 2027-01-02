import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useLmsTeacherNavigation } from "@/features/lms/components/use-lms-teacher-navigation";

const preview = vi.hoisted(() => ({ on: true }));
vi.mock("@/platform/auth/hooks/use-student-preview", () => ({ useIsStudentPreview: () => preview.on }));

function navigation({ permissions = ["*"], denied = [] as string[], previewClassId = "c1", unread = 0, unreadMessages = 0, reports = undefined as number | undefined } = {}) {
  const { result } = renderHook(() => useLmsTeacherNavigation({
    bootstrapPermissions: { grantedPermissions: permissions, deniedPermissions: denied },
    previewClassId,
    session: null,
    unreadMessageCount: unreadMessages,
    unreadNotificationCount: unread,
    reportCount: reports,
  }));
  const menu = result.current.filteredMenuGroups.flatMap((group) => group.items);
  const daily = result.current.mobileMoreItems.filter((item) => item.group === "Hằng ngày");
  return { menu, daily, more: result.current.mobileMoreItems, dock: result.current.mobileDockItems, entry: menu.find((item) => item.id === "student-preview"), tile: daily.find((item) => item.label === "Xem như học sinh") };
}

describe("«Xem như học sinh» in the teacher navigation", () => {
  beforeEach(() => { preview.on = true; });

  it("sits right after Hộp thư and at the end of Hằng ngày", () => {
    const { menu, daily } = navigation();
    expect(menu[menu.findIndex((item) => item.id === "notifications-inbox") + 1]?.id).toBe("student-preview");
    expect(daily.at(-1)?.label).toBe("Xem như học sinh");
  });

  it("shows the unread count on Hộp thư: capped in the menu, exact on the dock", () => {
    const { menu, dock } = navigation({ unread: 120 });
    expect(menu.find((item) => item.id === "notifications-inbox")?.badge).toBe("99+");
    expect(dock.find((item) => item.id === "inbox")?.badgeCount).toBe(120);
  });

  it("shows unread messages on Tin nhắn and on the closed branch, the tile and Tất cả that lead to it", () => {
    const { menu, more, dock } = navigation({ unreadMessages: 120 });
    const talk = menu.find((item) => item.id === "talk");
    expect([talk?.badge, talk?.children?.find((item) => item.id === "messages")?.badge]).toEqual(["99+", "99+"]);
    expect(more.find((item) => item.path === "/teacher/messages")?.badge).toBe("99+");
    expect(dock.find((item) => item.id === "all")?.badgeCount).toBe(120);
    expect(menu.find((item) => item.id === "notifications-inbox")?.badge).toBeUndefined();
  });

  it("opens the picked class, or the picker without one", () => {
    const picked = navigation();
    expect([picked.entry?.path, picked.tile?.path]).toEqual(["/student?previewClass=c1", "/student?previewClass=c1"]);
    const none = navigation({ previewClassId: "" });
    expect([none.entry?.path, none.tile?.path]).toEqual(["/student", "/student"]);
  });

  it.each([
    ["no permission", { permissions: ["lms.notification.read"] }],
    ["permission denied", { denied: ["elearning.student.preview"] }],
  ])("is hidden with %s", (_case, options) => {
    const { entry, tile } = navigation(options);
    expect(entry).toBeUndefined();
    expect(tile).toBeUndefined();
  });

  it("is hidden when the session is not a preview session", () => {
    preview.on = false;
    const { entry, tile } = navigation();
    expect(entry).toBeUndefined();
    expect(tile).toBeUndefined();
  });
});

describe("«Tin bị báo cáo» in the teacher navigation", () => {
  const path = "/teacher/reported-messages";
  const find = (options?: Parameters<typeof navigation>[0]) => {
    const { menu, more, dock } = navigation(options);
    return { entry: menu.find((item) => item.path === path), tile: more.find((item) => item.path === path), all: dock.find((item) => item.id === "all")?.badgeCount };
  };

  it("is absent until the server says the teacher may read reports", () => {
    const { entry, tile } = find();
    expect([entry, tile]).toEqual([undefined, undefined]);
  });

  it("shows after Hộp thư without a number when nothing waits", () => {
    const { menu } = navigation({ reports: 0 });
    expect(menu[menu.findIndex((item) => item.id === "notifications-inbox") + 1]?.path).toBe(path);
    expect(find({ reports: 0 }).entry?.badge).toBeUndefined();
  });

  it("carries the count on the menu, the tile and Tất cả", () => {
    const { entry, tile, all } = find({ reports: 3, unreadMessages: 2 });
    expect([entry?.badge, tile?.badge, all]).toEqual(["3", 3, 5]);
  });

  it("says 99+ at the server's limit of 100", () => {
    const { entry, tile } = find({ reports: 100 });
    expect([entry?.badge, tile?.badge]).toEqual(["99+", "99+"]);
  });
});
