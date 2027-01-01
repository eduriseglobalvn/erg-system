import { describe, expect, it } from "vitest";

import { lcmsWorkspacePaths } from "@/app/portal-route-registry";
import { flattenMenuItems, ADMIN_BASE_MENU_GROUPS } from "@/features/lcms/admin-menu";

const removedLabels = [
  "Học viên",
  "Khóa học",
  "Lớp học",
  "Buổi học",
  "Bài tập",
  "Tài chính",
  "Khác",
];

const removedPaths = [
  "students/list-center-student",
  "students/list-student-course",
  "students/list-class-enroll",
  "students/list-student-session",
  "students/list-student-assignment",
  "students/student-absence",
  "courses",
  "sessions",
  "assignments",
  "finance/orders",
  "finance/product-import-summaries",
  "finance/incomes",
  "finance/expenses",
  "finance/refunds",
  "finance/center-transactions",
  "finance/center-transactions/coins",
  "other/products",
  "other/partners",
];

describe("Admin pruned navigation contract", () => {
  it("lists no retired screen", () => {
    const items = flattenMenuItems(ADMIN_BASE_MENU_GROUPS);
    const labels = ADMIN_BASE_MENU_GROUPS.flatMap((group) => group.items.map((item) => item.label));
    const paths = items.flatMap((item) => item.path ? [item.path] : []);

    for (const label of removedLabels) expect(labels).not.toContain(label);
    expect(paths.filter((path) => ["/questions", "/quiz-bank", "/quiz-editor", "/resources"].includes(path))).toEqual([]);
    expect(paths).toEqual(expect.arrayContaining([
      "/employees",
      "/access",
      "/settings/audit-log",
    ]));
    // Màn hình cũ đã gộp vào «Quản lý truy cập».
    expect(paths).not.toContain("/settings/roles");
    // Không có API thật: báo cáo, tổng đài, Zalo, API key không được xuất hiện trong menu.
    expect(paths.filter((path) => path.startsWith("/report") || path.startsWith("/integration/setting-"))).toEqual([]);
    expect(paths).not.toEqual(expect.arrayContaining([
      "/setting/setting-center-feature",
      "/setting/promotions/price-discount-programs",
      "/setting/setting-center-task/task-status",
      "/setting/setting-center-customer/customer-status",
      "/setting/setting-class-room",
      "/setting/setting-calendar-event",
      "/setting/setting-criteria-score",
      "/setting/setting-income-expense",
    ]));
  });

  it("removes every retired LCMS workspace path while preserving school-management screens", () => {
    for (const path of removedPaths) expect(lcmsWorkspacePaths).not.toContain(path);
    expect(lcmsWorkspacePaths).toEqual(expect.arrayContaining([
      "schools/classes",
      "schools/students",
      "quiz-bank",
      "quiz-editor",
      "settings/permissions",
      "settings/roles",
    ]));
    expect(lcmsWorkspacePaths).not.toContain("setting/setting-center-feature");
  });
});
