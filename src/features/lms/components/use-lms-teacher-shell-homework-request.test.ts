import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { useLmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";

const api = vi.hoisted(() => ({
  bootstrap: vi.fn(),
  unread: vi.fn(async () => 0),
  homework: vi.fn(async () => ({ assignments: { items: [] }, classOptions: [] })),
}));
const viewer = vi.hoisted(() => ({ readOnly: false }));
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  const { twoScreenTeacherAccess: answer } = await import("@/test/fixtures/my-access-fixtures");
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.readOnly ? answer : null, {}) };
});
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: "/teacher", searchStr: "" }), useNavigate: () => vi.fn() }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ actions: {}, account: { id: "t1" }, session: { permissions: ["*"] } }) }));
vi.mock("@/platform/auth/hooks/use-student-preview", () => ({ useIsStudentPreview: () => false }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), hasApiBase: () => true }));
vi.mock("@/features/elearning/chat/realtime/use-inbox-realtime", () => ({ useInboxRealtime: () => undefined }));
vi.mock("@/features/elearning/chat/api/chat-api", async (original) => ({ ...(await original<object>()), loadUnreadCount: api.unread }));
vi.mock("@/features/lms/components/use-lms-teacher-notifications", () => ({ useLmsTeacherNotifications: () => 0 }));
vi.mock("@/features/lms/infrastructure/lms-dashboard-api", async (original) => ({ ...(await original<object>()), loadLmsDashboardBootstrap: api.bootstrap }));
vi.mock("@/features/lms/api/lms-teacher-homework-api", async (original) => ({ ...(await original<object>()), loadLmsTeacherHomeworkWorkspace: api.homework }));

it("asks for the class's assignments once, after the class list has arrived", async () => {
  let deliver: (value: unknown) => void = () => undefined;
  api.bootstrap.mockReturnValue(new Promise((resolve) => { deliver = resolve; }));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);

  const { result } = renderHook(() => useLmsTeacherShellController(), { wrapper });
  await waitFor(() => expect(api.bootstrap).toHaveBeenCalledTimes(1));
  // No class is known yet: the request for "every class" used to leave here and be thrown away.
  expect(api.homework).not.toHaveBeenCalled();

  deliver({ schools: [{ id: "s1", name: "Trường A" }], classes: [{ id: "c1", schoolId: "s1", className: "4A1" }], managementScope: undefined });
  await waitFor(() => expect(result.current.selectedClassId).toBe("c1"));
  await waitFor(() => expect(api.homework).toHaveBeenCalledTimes(1));
  expect(api.homework).toHaveBeenCalledWith(expect.objectContaining({ academicClassId: "c1" }), expect.anything());
  expect(api.unread).toHaveBeenCalled();
});

it("asks for neither assignments nor messages when the role has neither", async () => {
  viewer.readOnly = true;
  api.homework.mockClear();
  api.unread.mockClear();
  api.bootstrap.mockResolvedValue({ schools: [{ id: "s1", name: "Trường A" }], classes: [{ id: "c1", schoolId: "s1", className: "4A1" }], managementScope: undefined });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useLmsTeacherShellController(), { wrapper: ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children) });
  await waitFor(() => expect(result.current.selectedClassId).toBe("c1"));
  await new Promise((resolve) => { setTimeout(resolve, 20); });
  expect(api.homework).not.toHaveBeenCalled();
  expect(api.unread).not.toHaveBeenCalled();
});
