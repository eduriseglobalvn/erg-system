import { describe, expect, it } from "vitest";

import { flattenMenuItems } from "@/features/lcms/admin-menu";
import {
  COURSE_STRUCTURE_WORKSPACE_LABEL,
  LEARNING_RESOURCE_WORKSPACE_LABEL,
} from "@/components/learning-resources/learning-resource-workspace-labels";

import { pathMatches } from "@/components/portal/portal-sidebar-utils";
import { resolveActiveMenuItem } from "@/features/lcms/admin-portal-shell-helpers";

import { ADMIN_MENU_GROUPS } from "./admin-content-menu";

describe("Admin information architecture", () => {
  it("lists the authoring screens first under Học tập", () => {
    const learning = ADMIN_MENU_GROUPS[1]?.items.find((item) => item.id === "admin-learning");
    const paths = flattenMenuItems(ADMIN_MENU_GROUPS).flatMap((item) => (item.path ? [item.path] : []));

    expect(learning?.children?.[0]).toMatchObject({ label: COURSE_STRUCTURE_WORKSPACE_LABEL });
    // One entry "Bài tập": the question editor is a step inside it, not a second menu item.
    expect(learning?.children?.slice(0, 2).map((item) => item.path)).toEqual(["/admin/content/structure", "/admin/content/quiz-bank"]);
    expect(paths).not.toContain("/admin/content/quiz-editor");
    // "Tài nguyên" is closed (RESOURCES_ENABLED = false), so the menu does not list it.
    expect(learning?.children?.map((item) => item.label)).not.toContain(LEARNING_RESOURCE_WORKSPACE_LABEL);
    expect(paths.filter((path) => path !== "/admin" && !path.startsWith("/admin/"))).toEqual([]);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("still opens the question editor, under the Bài tập entry", () => {
    expect(resolveActiveMenuItem("/admin/content/quiz-editor")).toMatchObject({ label: "Bài tập", variant: "quiz-editor" });
    expect(pathMatches("/admin/content/quiz-bank", "/admin/content/quiz-editor", true)).toBe(true);
  });

  it("lists no screen that is empty or written for developers, and fits in seven rows under one section heading", () => {
    const paths = flattenMenuItems(ADMIN_MENU_GROUPS).flatMap((item) => (item.path ? [item.path] : []));
    expect(paths.filter((path) => path.startsWith("/admin/integrations") || path === "/admin/schools/assessments" || path === "/admin/schools/audit-log")).toEqual([]);
    expect(ADMIN_MENU_GROUPS.map((group) => group.label)).toEqual(["", "Quản lý"]);
    expect(ADMIN_MENU_GROUPS.flatMap((group) => group.items).map((item) => item.label)).toEqual(["Trang chủ", "Lịch giảng dạy", "Hộp thư", "Trường & lớp", "Học tập", "Chấm công", "Hệ thống"]);
  });
});
