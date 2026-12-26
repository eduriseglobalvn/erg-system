import { expect, test } from "vitest";

import { ADMIN_MENU_GROUPS } from "@/features/lcms/admin-content/admin-content-menu";
import { flattenMenuItems } from "@/features/lcms/admin-menu";

import { getSeoForLocation, SITE_SEO } from "./seo";

test("public pages keep the site title and may be indexed", () => {
  expect(getSeoForLocation("/")).toMatchObject({ title: SITE_SEO.title, indexable: true });
  expect(getSeoForLocation("/login/")).toMatchObject({ title: SITE_SEO.title, indexable: true });
});

test("signed-in pages get their own tab title and stay out of search results", () => {
  expect(getSeoForLocation("/teacher/attendance")).toMatchObject({ title: "Điểm danh | ERG LMS", indexable: false });
  expect(getSeoForLocation("/admin/schools/classes").title).toBe("Trường & lớp | ERG LMS");
  expect(getSeoForLocation("/student/help").title).toBe("Hướng dẫn | ERG LMS");
  expect(getSeoForLocation("/admin/notifications/compose/abc").title).toBe("Soạn thông báo | ERG LMS");
  expect(getSeoForLocation("/teacher/unknown-page").title).toBe("Giáo viên | ERG LMS");
  expect(getSeoForLocation("/profile").title).toBe("Hồ sơ | ERG LMS");
});

test("every admin menu page has its own tab title instead of its parent's", () => {
  const title = (path: string) => getSeoForLocation(path).title;
  for (const item of flattenMenuItems(ADMIN_MENU_GROUPS)) {
    // A tab of a page ("?view=…") shares that page's title.
    if (!item.path || item.path === "/admin" || item.path.includes("?")) continue;
    expect(title(item.path), item.path).not.toBe(title(item.path.slice(0, item.path.lastIndexOf("/"))));
  }
});
