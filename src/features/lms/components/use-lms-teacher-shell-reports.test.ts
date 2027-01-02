import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { useLmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";

const asked = vi.hoisted(() => [] as boolean[]);
const navigation = vi.hoisted(() => vi.fn((_: { reportCount?: number }) => ({ filteredMenuGroups: [] })));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ pathname: "/teacher/timekeeping", searchStr: "" }), useNavigate: () => vi.fn() }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ actions: {}, account: { id: "t1" }, session: {} }) }));
const granted = vi.hoisted(() => new Set<string>());
vi.mock("@/platform/auth/access/my-access", () => ({ useMyAccess: () => ({ mayRead: (...keys: string[]) => keys.some((key) => granted.has(key)) }) }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<object>()), hasApiBase: () => true }));
vi.mock("@/features/elearning/chat/realtime/use-inbox-realtime", () => ({ useInboxRealtime: () => {} }));
vi.mock("@/features/elearning/chat/api/chat-api", async (original) => ({ ...(await original<object>()), loadUnreadCount: async () => 0 }));
vi.mock("@/features/lms/infrastructure/lms-dashboard-api", () => ({ loadLmsDashboardBootstrap: () => new Promise(() => {}) }));
vi.mock("@/features/lms/components/use-lms-teacher-notifications", () => ({ useLmsTeacherNotifications: () => 0 }));
vi.mock("@/features/lms/components/use-lms-teacher-navigation", () => ({ useLmsTeacherNavigation: navigation }));
vi.mock("@/features/elearning/chat/api/teacher-reports-query", () => ({
  useTeacherReports: (enabled: boolean) => {
    asked.push(enabled);
    return { data: enabled ? [{}, {}] : undefined };
  },
}));

const client = new QueryClient();
const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);

it("asks for the reports only after the first paint and hands the count to the menu", async () => {
  granted.add("elearning.discussion.moderate");
  renderHook(() => useLmsTeacherShellController(), { wrapper });
  expect(asked[0]).toBe(false);
  expect(navigation.mock.calls[0]![0].reportCount).toBeUndefined();
  await waitFor(() => expect(navigation.mock.lastCall![0].reportCount).toBe(2));
});

it("does not ask for a teacher who may not open the screen, so no number appears without its entry", async () => {
  granted.clear();
  granted.add("support.ticket.manage");
  asked.length = 0;
  renderHook(() => useLmsTeacherShellController(), { wrapper });
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect(asked).not.toContain(true);
});
