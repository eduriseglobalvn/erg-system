import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createMemoryHistory, createRootRoute, createRoute, createRouter, RouterProvider } from "@tanstack/react-router";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { AccessConsolePage } from "@/features/iam/components/access-console-page";
import { createIamApi } from "@/test/fixtures/iam-fixtures";

const state = vi.hoisted(() => ({ request: undefined as unknown }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: (...args: unknown[]) => (state.request as (...input: unknown[]) => Promise<unknown>)(...args),
}));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/auth/api/auth-storage")>()),
  getAuthScope: () => ({ session: { deniedPermissions: [], permissions: ["*"] } }),
}));

function open(href: string) {
  const root = createRootRoute();
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [href] }),
    routeTree: root.addChildren([
      createRoute({ component: AccessConsolePage, getParentRoute: () => root, path: "/admin/access" }),
      createRoute({ component: () => <p>Trang nhật ký</p>, getParentRoute: () => root, path: "/admin/settings/audit-log" }),
    ]),
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // The app registers its own router type; this one is only for the test.
  render(<QueryClientProvider client={client}><RouterProvider router={router as never} /></QueryClientProvider>);
  return router;
}

let api: ReturnType<typeof createIamApi>;
beforeEach(() => { api = createIamApi(); state.request = api.request; });
afterEach(cleanup);

test("the address opens the tab, the row and the filter it names", async () => {
  const router = open("/admin/access?tab=members&role=role_x_books");
  await screen.findByText("Nguyễn Văn An");
  expect(api.last("GET", "members")?.params.roleId).toBe("role_x_books");
  fireEvent.click(screen.getByRole("tab", { name: /Vai trò/ }));
  await waitFor(() => expect(router.state.location.search).toEqual({ tab: "roles" }));
});

test("leaving with unsaved switches asks first; staying keeps them; saving does not ask", async () => {
  const router = open("/admin/access?tab=roles&id=role_x_books&mode=edit");
  const chot = await screen.findByRole("switch", { name: "Điểm · Chốt" });
  fireEvent.click(chot);
  fireEvent.click(screen.getByRole("tab", { name: "Nhật ký" }));
  expect(await screen.findByText("Bỏ thay đổi chưa lưu?")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Ở lại" }));
  await waitFor(() => expect(screen.queryByText("Bỏ thay đổi chưa lưu?")).toBeNull());
  expect(router.state.location.pathname).toBe("/admin/access");
  expect(screen.getByRole("switch", { name: "Điểm · Chốt (khác mặc định)" })).toBeChecked();
  fireEvent.click(screen.getByRole("button", { name: "Lưu thay đổi" }));
  await waitFor(() => expect(router.state.location.search).toEqual({ id: "role_x_books", tab: "roles" }));
  expect(screen.queryByText("Bỏ thay đổi chưa lưu?")).toBeNull();
});

test("«Bỏ thay đổi» lets the person go", async () => {
  const router = open("/admin/access?tab=roles&id=role_x_books&mode=edit");
  fireEvent.click(await screen.findByRole("switch", { name: "Điểm · Chốt" }));
  fireEvent.click(screen.getByRole("tab", { name: "Nhật ký" }));
  // Two buttons share the words: the panel's reset and the dialog's.
  await screen.findByText("Bỏ thay đổi chưa lưu?");
  fireEvent.click(screen.getAllByRole("button", { name: "Bỏ thay đổi" }).at(-1)!);
  expect(await screen.findByText("Trang nhật ký")).toBeInTheDocument();
  expect(router.state.location.pathname).toBe("/admin/settings/audit-log");
});

test("changing the starting role of a new role keeps what was typed and does not ask", async () => {
  const router = open("/admin/access?tab=roles&mode=new");
  fireEvent.change(await screen.findByRole("textbox", { name: /Tên vai trò/ }), { target: { value: "Vai trò thử" } });
  fireEvent.mouseDown(screen.getByRole("combobox", { name: "Bắt đầu từ vai trò" }));
  fireEvent.click(await screen.findByRole("option", { name: "Chức danh Sổ sách" }));
  await waitFor(() => expect(router.state.location.search).toEqual({ id: "role_x_books", mode: "new", tab: "roles" }));
  expect(screen.queryByText("Bỏ thay đổi chưa lưu?")).toBeNull();
  expect(screen.getByRole("textbox", { name: /Tên vai trò/ })).toHaveValue("Vai trò thử");
});
