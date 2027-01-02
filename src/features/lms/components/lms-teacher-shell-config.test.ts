import { describe, expect, it } from "vitest";

import { LEARNING_RESOURCE_WORKSPACE_LABEL, RESOURCES_ENABLED } from "@/components/learning-resources/learning-resource-workspace-labels";
import { filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";
import {
  LMS_MENU_GROUPS,
  lmsMobileMoreItems,
  lmsNavItems,
  resolveLmsMobileSection,
  resolveMobileTitle,
  resolveSection,
  visibleLmsDockItems,
} from "@/features/lms/components/lms-teacher-shell-config";

const menuPaths = () => LMS_MENU_GROUPS.flatMap((group) => group.items).flatMap((item) => [item.path, ...(item.children ?? []).map((child) => child.path)]).filter((path): path is string => Boolean(path));

describe("Teacher workspace navigation state", () => {
  it.each([
    ["/teacher", "home"],
    ["/teacher/home", "home"],
    ["/teacher/dashboard", "home"],
    ["/home", "home"],
    ["/teacher/calendar", "calendar"],
    ["/teacher/calendar/week/2026-08-12", "calendar"],
    ["/calendar", "calendar"],
    ["/teacher/learning", "learning"],
    ["/teacher/homework", "learning"],
    ["/teacher/homework/exercise-bank", "learning"],
    ["/teacher/homework/exercise-bank/item-1", "learning"],
    ["/teacher/homework/progress", "learning"],
    ["/teacher/homework/class", "learning"],
    ["/teacher/homework/student-groups", "learning"],
    ["/teacher/reports", "learning"],
    ["/teacher/notifications", "inbox"],
    ["/teacher/notifications/abc", "inbox"],
    ["/notifications/notification-1", "inbox"],
    ["/teacher/timekeeping/requests", "timekeeping"],
    ["/teacher/account", "all"],
    ["/teacher/account/login-logs", "all"],
    ["/teacher/help", "all"],
    ["/teacher/attendance", "calendar"],
    ["/teacher/class-log", "calendar"],
    ["/teacher/score", "learning"],
    ["/teacher/leaderboard", "learning"],
    ["/teacher/games", "learning"],
    ["/teacher/messages", "inbox"],
    ["/teacher/discussion", "inbox"],
  ] as const)("selects the correct mobile dock item for %s", (pathname, expected) => {
    expect(resolveLmsMobileSection(pathname)).toBe(expected);
  });

  it("lists the teacher dock in order and hides tabs the teacher cannot open", () => {
    expect(visibleLmsDockItems(() => true).map((item) => item.id)).toEqual(["home", "calendar", "learning", "inbox", "timekeeping", "all"]);
    expect(visibleLmsDockItems((path) => !path.includes("/timekeeping")).map((item) => item.id)).toEqual(["home", "calendar", "learning", "inbox", "all"]);
    expect(visibleLmsDockItems(() => true).find((item) => item.id === "all")?.opensSheet).toBe(true);
  });

  it("keeps the Tất cả entry even when the account route is not permitted", () => {
    expect(visibleLmsDockItems((path) => !path.endsWith("/account")).map((item) => item.id)).toEqual(["home", "calendar", "learning", "inbox", "timekeeping", "all"]);
  });

  it("titles the mobile top bar by screen instead of the dock tab", () => {
    expect(resolveMobileTitle("/teacher/homework/exercise-bank", "learning", "Bài tập")).toBe("Kho luyện tập");
    expect(resolveMobileTitle("/teacher/homework/progress", "learning", "Bài tập")).toBe("Tiến độ học tập");
    expect(resolveMobileTitle("/teacher/homework/student-groups", "learning", "Bài tập")).toBe("Nhóm học sinh");
    expect(resolveMobileTitle("/teacher/homework", "learning", "Bài tập")).toBe("Bài đã giao");
    expect(resolveMobileTitle("/teacher/attendance", "calendar", "Điểm danh")).toBe("Điểm danh");
    expect(resolveMobileTitle("/teacher/reports", "learning", "Báo cáo lớp")).toBe("Báo cáo lớp");
    expect(resolveMobileTitle("/teacher/calendar", "calendar", "Lịch làm việc")).toBe("Lịch");
    expect(resolveMobileTitle("/teacher/score", "learning", "Bảng điểm")).toBe("Bảng điểm");
  });

  it("uses the shared resource label; until the workspace opens, only the sidebar lists it, with a badge", () => {
    expect(lmsNavItems.find((item) => item.id === "resources")?.label).toBe(LEARNING_RESOURCE_WORKSPACE_LABEL);
    const entry = LMS_MENU_GROUPS.flatMap((group) => group.items).flatMap((item) => item.children ?? []).find((item) => item.path === "/teacher/resources");
    expect(entry?.badge).toBe(RESOURCES_ENABLED ? undefined : "Sắp ra mắt");
    expect(lmsMobileMoreItems.some((item) => item.path === "/teacher/resources")).toBe(RESOURCES_ENABLED);
  });

  it("lists the daily screens, then one section per kind of work", () => {
    expect(LMS_MENU_GROUPS.map((group) => group.label)).toEqual(["", "Giảng dạy", "Trợ giúp"]);
    expect(LMS_MENU_GROUPS.flatMap((group) => group.items).map((item) => item.label)).toEqual(["Hôm nay", "Lịch dạy", "Điểm danh", "Sổ đầu bài", "Hộp thư", "Tin bị báo cáo", "Xem như học sinh", "Bài tập", "Lớp học", "Thi đua & PET", "Trao đổi", "Chấm công", "Hướng dẫn"]);
  });

  it("reaches every sidebar screen on the phone, from the dock or from Tất cả, never from both", () => {
    const dock = visibleLmsDockItems(() => true).filter((item) => !item.opensSheet).map((item) => (item.id === "home" ? "/teacher/home" : item.path));
    const sheet = lmsMobileMoreItems.map((item) => item.path);
    expect(sheet.filter((path) => dock.includes(path))).toEqual([]);
    // The guide opens from the account rows of "Tất cả", Chi tiết XP is a tab of Thi đua, Tài nguyên is not open yet.
    const elsewhere = ["/teacher/help", "/teacher/leaderboard?view=detail", "/teacher/resources"];
    expect(menuPaths().filter((path) => !dock.includes(path) && !sheet.includes(path) && !elsewhere.includes(path))).toEqual([]);
  });

  it("keeps one sidebar entry per function: inbox carries the send button, progress opens from the list (BUG-077)", () => {
    const paths = menuPaths();
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain("/teacher/notifications");
    expect(paths).not.toContain("/teacher/notifications/compose");
    expect(paths).not.toContain("/teacher/homework/progress");
    // A teacher without class rights gets no empty «Lớp học» row.
    expect(filterLmsNavigation(LMS_MENU_GROUPS, ["lms.notification.read"], []).flatMap((group) => group.items).map((item) => item.id))
      .toEqual(["lms-home", "notifications-inbox", "help"]);
    expect(resolveMobileTitle("/teacher/notifications/compose", "inbox", "Hộp thư")).toBe("Gửi thông báo");
  });

  it.each([
    ["/teacher/homework/assign", "homework"],
    ["/teacher/homework/exercise-bank/item-1", "homework"],
    ["/teacher/calendar/week/2026-08-12", "schedule"],
    ["/teacher/notifications/notification-1", "homework"],
    ["/teacher/timekeeping/timesheet", "timekeeping"],
  ] as const)("keeps the desktop section context for nested route %s", (pathname, expected) => {
    expect(resolveSection(pathname)).toBe(expected);
  });
});
