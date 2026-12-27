import { describe, expect, it } from "vitest";

import { currentMenuPath, pathMatches } from "./portal-sidebar-utils";

describe("pathMatches", () => {
  it("matches home path only when on home path", () => {
    expect(pathMatches("/admin", "/admin", true)).toBe(true);
    expect(pathMatches("/admin", "/admin/", true)).toBe(true);
  });

  it("does not match root workspace path when visiting sub-routes", () => {
    // When visiting school management, "Trang chủ" (/admin) must NOT be active!
    expect(pathMatches("/admin", "/admin/school", true)).toBe(false);
    expect(pathMatches("/admin", "/admin/school-management", true)).toBe(false);
    expect(pathMatches("/admin", "/admin/reports", true)).toBe(false);
    expect(pathMatches("/admin", "/admin/users", true)).toBe(false);

    // Same for teacher home
    expect(pathMatches("/teacher/home", "/teacher/classes", true)).toBe(false);
    expect(pathMatches("/", "/report", true)).toBe(false);
  });

  it("lights teacher «Hôm nay» on the teacher landing page", () => {
    expect(pathMatches("/teacher/home", "/teacher", true)).toBe(true);
    expect(pathMatches("/teacher/home", "/teacher/", true)).toBe(true);
    expect(pathMatches("/teacher/home", "/teacher/dashboard", true)).toBe(true);
    expect(pathMatches("/teacher/homework", "/teacher", true)).toBe(false);
    // Admin «Trang chủ» keeps its own rule.
    expect(pathMatches("/admin", "/teacher", true)).toBe(false);
  });

  it("lights «Bài đã giao» on an activity's progress page, not on the assign page", () => {
    expect(pathMatches("/teacher/homework", "/teacher/homework/progress")).toBe(true);
    expect(pathMatches("/teacher/homework", "/teacher/homework/assign")).toBe(false);
  });

  it("allows prefix matching for nested non-root branches", () => {
    expect(pathMatches("/admin/content", "/admin/content/resources", true)).toBe(true);
    expect(pathMatches("/admin/content", "/admin/content/quiz-bank", true)).toBe(true);
    expect(pathMatches("/admin/content", "/admin/other", true)).toBe(false);
  });
});

it("lights the entry of a tab instead of its page", () => {
  const groups = [{ items: [{ label: "Học tập", children: [{ label: "Thi đua", path: "/admin/leaderboard" }, { label: "PET", path: "/admin/leaderboard?view=pet" }] }] }];
  expect(currentMenuPath(groups, "/admin/leaderboard", "?view=pet")).toBe("/admin/leaderboard?view=pet");
  expect(currentMenuPath(groups, "/admin/leaderboard", "?view=rank")).toBe("/admin/leaderboard");
  expect(currentMenuPath(groups, "/admin/leaderboard", undefined)).toBe("/admin/leaderboard");
});
