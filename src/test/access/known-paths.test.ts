import { expect, it } from "vitest";

import { createAppRouter } from "@/routes/app-routes";
import { routePermissionForPath } from "@/platform/auth/permissions/route-permission-matrix";
import { workspaceOfPath } from "@/platform/auth/access/route-access";
import { ACCESS_KNOWN_PATHS } from "@/test/fixtures/my-access-fixtures";

const { routesByPath } = createAppRouter() as unknown as { routesByPath: Record<string, unknown> };

// A path the server decides about but the app does not have would make a menu entry lead to "Không tìm thấy trang".
it.each(ACCESS_KNOWN_PATHS)("%s is a page of this app with a matrix row as fallback", (path) => {
  expect(Object.keys(routesByPath)).toContain(path);
  const workspace = workspaceOfPath(path);
  expect(workspace).toBeTruthy();
  expect(routePermissionForPath(path, workspace!)).toBeTruthy();
});
