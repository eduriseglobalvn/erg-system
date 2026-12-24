import { describe, expect, it } from "vitest";

import { flattenMenuItems } from "@/features/lcms/admin-menu";
import {
  COURSE_STRUCTURE_WORKSPACE_LABEL,
  LEARNING_RESOURCE_WORKSPACE_LABEL,
} from "@/components/learning-resources/learning-resource-workspace-labels";

import { pathMatches } from "@/components/portal/portal-sidebar-utils";
import { resolveActiveMenuItem } from "@/features/lcms/admin-portal-shell-helpers";

import { ADMIN_CONTENT_MENU_ITEM, ADMIN_MENU_GROUPS } from "./admin-content-menu";

describe("Admin information architecture", () => {
  it("presents one Admin workspace with authoring nested under Content", () => {
    const items = flattenMenuItems(ADMIN_MENU_GROUPS);
    const paths = items.flatMap((item) => (item.path ? [item.path] : []));

    expect(ADMIN_CONTENT_MENU_ITEM.path).toBe("/admin/content");
    expect(ADMIN_CONTENT_MENU_ITEM.children?.[0]).toMatchObject({ label: COURSE_STRUCTURE_WORKSPACE_LABEL });
    // "Tài nguyên" is closed (RESOURCES_ENABLED = false), so the menu does not list it.
    expect(ADMIN_CONTENT_MENU_ITEM.children?.map((item) => item.label)).not.toContain(LEARNING_RESOURCE_WORKSPACE_LABEL);
    // One entry "Bài tập": the question editor is a step inside it, not a second menu item.
    expect(ADMIN_CONTENT_MENU_ITEM.children?.map((item) => item.path)).toEqual([
      "/admin/content/structure",
      "/admin/content/quiz-bank",
    ]);
    expect(ADMIN_CONTENT_MENU_ITEM.children?.map((item) => item.label)).toContain("Bài tập");
    expect(paths).toEqual(expect.arrayContaining([
      "/admin/content",
      "/admin/content/structure",
      "/admin/content/quiz-bank",
    ]));
    expect(paths).not.toContain("/admin/content/quiz-editor");
    expect(paths).not.toEqual(expect.arrayContaining(["/resources", "/quiz-bank", "/questions", "/quiz-editor"]));
    expect(items.map((item) => item.label)).toContain("Nội dung");
    expect(items.map((item) => item.label).join(" ")).not.toMatch(/LCMS|author portal/i);
  });

  it("still opens the question editor, under the Bài tập entry", () => {
    expect(resolveActiveMenuItem("/admin/content/quiz-editor")).toMatchObject({ label: "Bài tập", variant: "quiz-editor" });
    expect(pathMatches("/admin/content/quiz-bank", "/admin/content/quiz-editor", true)).toBe(true);
  });

  it("lists no screen that is empty or written for developers, and names the groups after Giảng dạy", () => {
    const paths = flattenMenuItems(ADMIN_MENU_GROUPS).flatMap((item) => (item.path ? [item.path] : []));
    expect(paths.filter((path) => path.startsWith("/admin/integrations") || path === "/admin/schools/assessments" || path === "/admin/schools/audit-log")).toEqual([]);
    expect(ADMIN_MENU_GROUPS.map((group) => group.label).filter(Boolean)).toEqual(["Giảng dạy", "Vận hành", "Hệ thống"]);
    expect(ADMIN_MENU_GROUPS.find((group) => group.label === "Hệ thống")?.items.map((item) => item.label)).toContain("Hỗ trợ");
  });
});
