import { describe, expect, it } from "vitest";

import { filterAdminMenuGroups, canNavigateToAdminPath, visibleAdminDockItems } from "@/features/lcms/admin-mobile-dock-config";
import { ADMIN_MENU_GROUPS } from "@/features/lcms/admin-content/admin-content-menu";
import { flattenMenuItems } from "@/features/lcms/admin-menu";
import { filterLmsNavigation } from "@/features/lms/navigation/lms-navigation";
import { LMS_MENU_GROUPS } from "@/features/lms/components/lms-teacher-shell-config";
import { amsMenuGroupsFor } from "@/features/ams/components/ams-shell-config";
import { createMyAccessView } from "@/platform/auth/access/my-access";
import { parseMyAccess, type MyAccess } from "@/platform/auth/access/my-access-types";
import { isRouteOpen } from "@/platform/auth/access/route-access";
import { centreAccess, moneyReaderAccess, twoScreenTeacherAccess, viewOnlySchoolAccess } from "@/test/fixtures/my-access-fixtures";

const none = { permissions: [] };
const labels = (groups: Parameters<typeof flattenMenuItems>[0]) => flattenMenuItems(groups).filter((item) => item.path).map((item) => item.label);
const adminMenu = (access: MyAccess) => labels(filterAdminMenuGroups(ADMIN_MENU_GROUPS, (path) => canNavigateToAdminPath(path, access.permissions, [], access)));

describe("isRouteOpen", () => {
  it("lets the server decide about a known path, whatever the matrix says", () => {
    expect(isRouteOpen("/admin", "ADMIN", none, null)).toBe(false);
    expect(isRouteOpen("/admin", "ADMIN", none, viewOnlySchoolAccess)).toBe(true);
    // The matrix would open it with this permission; the server does not list it as allowed.
    expect(isRouteOpen("/admin/employees", "ADMIN", { permissions: ["users.manage"] }, viewOnlySchoolAccess)).toBe(false);
  });

  it("keeps the matrix for a path the server does not know", () => {
    expect(isRouteOpen("/admin/settings/roles", "ADMIN", none, viewOnlySchoolAccess)).toBe(false);
    expect(isRouteOpen("/admin/settings/roles", "ADMIN", none, centreAccess)).toBe(true);
    expect(isRouteOpen("/ams/m/scan", "AMS", none, centreAccess)).toBe(true);
  });

  it("gives a detail page the answer of its screen, unless it has a matrix row of its own", () => {
    expect(isRouteOpen("/ams/assets/a-1", "AMS", none, centreAccess)).toBe(true);
    expect(isRouteOpen("/ams/assets/bulk-edit", "AMS", none, centreAccess)).toBe(false);
    expect(isRouteOpen("/admin/notifications/n-1", "ADMIN", none, viewOnlySchoolAccess)).toBe(true);
    expect(isRouteOpen("/admin/notifications/compose", "ADMIN", none, viewOnlySchoolAccess)).toBe(false);
  });

  it("refuses a path without a matrix row even for everything", () => {
    expect(isRouteOpen("/admin/no-such-page", "ADMIN", { permissions: ["*"] }, viewOnlySchoolAccess)).toBe(false);
  });
});

describe("menus follow the same rule", () => {
  it("shows the view-only school account its screens and nothing else", () => {
    expect(adminMenu(viewOnlySchoolAccess)).toEqual([
      "Trang chủ", "Lịch giảng dạy", "Hộp thư", "Danh sách trường", "Người học", "Giáo viên phụ trách", "Giám sát đào tạo", "Bảng điểm lớp", "Sổ đầu bài",
    ]);
    expect(visibleAdminDockItems((path) => canNavigateToAdminPath(path, [], [], viewOnlySchoolAccess)).map((item) => item.id)).toEqual(["home", "calendar", "schools", "inbox", "all"]);
  });

  it("shows a two-screen teacher account only those two, without a home or a guide it cannot open", () => {
    expect(labels(filterLmsNavigation(LMS_MENU_GROUPS, twoScreenTeacherAccess.permissions, [], twoScreenTeacherAccess))).toEqual(["Điểm danh", "Học sinh"]);
  });

  it("shows the asset portal per action: money pages to the reader of prices only, no create page to either", () => {
    const amsMenu = (access: MyAccess) => labels(amsMenuGroupsFor(createMyAccessView(access, {}).canOpen));
    expect(amsMenu(moneyReaderAccess)).toEqual(expect.arrayContaining(["Khấu hao & báo cáo", "Google Sheets & xuất file", "Kiểm kê"]));
    expect(amsMenu(centreAccess)).not.toContain("Khấu hao & báo cáo");
    for (const access of [moneyReaderAccess, centreAccess]) {
      expect(amsMenu(access)).not.toEqual(expect.arrayContaining(["Nhập lô mua"]));
      expect(amsMenu(access)).not.toContain("Bàn giao cho trường");
      expect(amsMenu(access)).not.toContain("Danh mục & quy tắc");
    }
  });
});

describe("createMyAccessView", () => {
  it("answers buttons and widgets from the server's lists", () => {
    const view = createMyAccessView(viewOnlySchoolAccess, {});
    expect(view.canButton("admin.schools", "create")).toBe(false);
    expect(view.canButton("admin.class_scores", "export")).toBe(true);
    expect(view.canButton("admin.not_there", "x")).toBe(false);
    expect(view.canWidget("ams.home.status")).toBe(false);
    expect(view.can("lms.grade.read")).toBe(true);
  });

  it("without the server's answer keeps every button and judges by the session", () => {
    const view = createMyAccessView(null, { permissions: ["ams.read"], deniedPermissions: [] });
    expect(view.canButton("admin.schools", "create")).toBe(true);
    expect(view.canOpen("/ams/assets")).toBe(true);
    expect(view.canOpen("/ams/depreciation")).toBe(false);
  });
});

it("rejects an answer of another shape", () => {
  expect(parseMyAccess(viewOnlySchoolAccess)).toEqual(viewOnlySchoolAccess);
  for (const other of [null, {}, [], { ...viewOnlySchoolAccess, routes: {} }, { ...viewOnlySchoolAccess, buttons: { a: "b" } }]) expect(parseMyAccess(other)).toBeNull();
});
