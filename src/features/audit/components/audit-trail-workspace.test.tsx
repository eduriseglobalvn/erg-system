import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

import { AuditTrailWorkspace } from "@/features/audit/components/audit-trail-workspace";
import { listAuditEvents } from "@/features/audit/api/audit-api";

vi.mock("@/features/audit/api/audit-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/audit/api/audit-api")>()),
  listAuditEvents: vi.fn(),
}));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  hasApiBase: () => true,
  isBffAuthEnabled: () => true,
}));

const auth = vi.hoisted(() => ({ permissions: [] as string[] }));
vi.mock("@/platform/auth/api/auth-storage", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/auth/api/auth-storage")>()),
  getAuthScope: () => ({ session: { permissions: auth.permissions, deniedPermissions: [] } }),
}));

const UUID = "01a171e6-1111-4222-8333-444455556666";

function renderWorkspace() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><AuditTrailWorkspace /></QueryClientProvider>);
}

afterEach(() => { vi.clearAllMocks(); auth.permissions = []; });

test("shows an inline error with retry instead of a skeleton when the API fails", async () => {
  vi.mocked(listAuditEvents).mockRejectedValueOnce(new Error("HTTP 500"));
  vi.mocked(listAuditEvents).mockResolvedValueOnce({ hasNext: false, items: [], page: 0, size: 25, totalElements: 0, totalPages: 0 });
  renderWorkspace();
  expect(await screen.findByText("Không thể tải nhật ký")).toBeTruthy();
  expect(document.querySelector(".MuiSkeleton-root")).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
  await waitFor(() => expect(listAuditEvents).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(screen.queryByText("Không thể tải nhật ký")).toBeNull());
});

test("renders no raw UUIDs and formats time as dd/MM/yyyy", async () => {
  vi.mocked(listAuditEvents).mockResolvedValue({
    hasNext: false,
    items: [{ action: "UPDATE", id: "e1", occurredAt: "2026-03-07T10:05:00", outcome: "SUCCESS", resourceId: UUID, resourceType: "SCHOOL", scopeId: UUID, scopeType: "SCHOOL", details: {} }],
    page: 0,
    size: 25,
    totalElements: 1,
    totalPages: 1,
  });
  const { container } = renderWorkspace();
  expect(await screen.findByText("UPDATE")).toBeTruthy();
  expect(container.textContent).not.toContain(UUID);
  expect(container.textContent).not.toContain("01a171e6");
  expect(container.textContent).toContain("07/03/2026 10:05");
});

test("filter bar has Áp dụng as the contained button and Đặt lại as text", async () => {
  vi.mocked(listAuditEvents).mockResolvedValue({ hasNext: false, items: [], page: 0, size: 25, totalElements: 0, totalPages: 0 });
  renderWorkspace();
  expect(screen.getByRole("button", { name: "Áp dụng" }).className).toContain("MuiButton-contained");
  expect(screen.getByRole("button", { name: "Đặt lại" }).className).toContain("MuiButton-text");
  expect(document.querySelector('input[type="date"]')).toBeNull();
});

test("audit page filters and hides export without audit.export", async () => {
  vi.mocked(listAuditEvents).mockResolvedValue({ hasNext: false, items: [], page: 0, size: 25, totalElements: 0, totalPages: 0 });
  const { unmount } = renderWorkspace();
  expect(screen.getByLabelText("Người thực hiện")).toBeTruthy();
  expect(screen.getByLabelText("Chức năng")).toBeTruthy();
  expect(screen.getByLabelText("Kết quả")).toBeTruthy();
  expect(screen.getAllByLabelText("Từ ngày")).toBeTruthy();
  expect(screen.queryByRole("button", { name: /Xuất/ })).toBeNull();
  unmount();

  auth.permissions = ["audit.export"];
  renderWorkspace();
  expect(screen.getByRole("button", { name: /Xuất/ })).toBeTruthy();
});

test("labels actions, hides student activity by default and opens the detail on a row click", async () => {
  const entry = (id: string, action: string, details: Record<string, unknown>) => ({ action, id, occurredAt: "2026-03-07T10:05:00", outcome: "SUCCESS" as const, resourceType: "GRAPHQL", details });
  vi.mocked(listAuditEvents).mockResolvedValue({
    hasNext: false,
    items: [
      entry("e1", "feedPet", { roles: ["lms.learner"] }),
      entry("e2", "auth.login.success", { portal: "ADMIN" }),
      entry("e3", "upsertGradebookScore", { roles: ["lms.instructor"], ip: "10.0.0.1" }),
      entry("e4", "some.unknown.code", { roles: ["system.super_admin"] }),
    ],
    page: 0, size: 100, totalElements: 4, totalPages: 1,
  });
  renderWorkspace();
  expect(await screen.findByText("Nhập điểm")).toBeTruthy();
  expect(screen.getByText("Đăng nhập thành công")).toBeTruthy();
  expect(screen.getByText("some.unknown.code")).toBeTruthy();
  expect(screen.getByText("Giáo viên")).toBeTruthy();
  expect(screen.getByText("Quản trị")).toBeTruthy();
  expect(screen.queryByText("Cho PET ăn")).toBeNull();
  expect(screen.queryByRole("columnheader", { name: "Phạm vi" })).toBeNull();

  fireEvent.click(screen.getByRole("button", { name: "Hiện tất cả" }));
  expect(await screen.findByText("Cho PET ăn")).toBeTruthy();

  fireEvent.click(screen.getByText("Nhập điểm"));
  expect(await screen.findByText("Mã hành động")).toBeTruthy();
  expect(screen.getByText(/10\.0\.0\.1/)).toBeTruthy();
});
