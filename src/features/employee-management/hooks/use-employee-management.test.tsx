import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { teachingKeys } from "@/features/timekeeping/api/timekeeping-teaching-api";
import { mapEmployeeListDto } from "@/lib/api/mappers/admin-contract-mappers";

const mocks = vi.hoisted(() => ({
  listEmployeeSecurityEvents: vi.fn(),
  listEmployeeSecurityFeed: vi.fn(),
  unlockEmployeeLogin: vi.fn(),
  getEmployee: vi.fn(),
  updateEmployee: vi.fn(),
}));

vi.mock("@/features/employee-management/api/employee-management-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/employee-management/api/employee-management-api")>()),
  listEmployeeSecurityEvents: mocks.listEmployeeSecurityEvents,
  listEmployeeSecurityFeed: mocks.listEmployeeSecurityFeed,
  unlockEmployeeLogin: mocks.unlockEmployeeLogin,
  getEmployee: mocks.getEmployee,
  updateEmployee: mocks.updateEmployee,
}));

beforeEach(() => {
  mocks.listEmployeeSecurityEvents.mockReset();
  mocks.listEmployeeSecurityFeed.mockReset();
  mocks.listEmployeeSecurityFeed.mockResolvedValue({ items: [], page: 1, limit: 20, total: 0, totalPages: 0 });
});

test("employee timeline reads the unified feed for the selected user", async () => {
  const { useEmployeeSecurityEvents } = await import("@/features/employee-management/hooks/use-employee-management");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;

  const { result } = renderHook(() => useEmployeeSecurityEvents("tenant-a", "user-1", 1, 20), { wrapper });

  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(mocks.listEmployeeSecurityFeed).toHaveBeenCalledWith(
    { userId: "user-1", page: 1, limit: 20 },
    expect.any(AbortSignal),
  );
  expect(mocks.listEmployeeSecurityEvents).not.toHaveBeenCalled();
});

test("unlocking a login stores the returned account and refreshes only the security logs", async () => {
  const lockedDetail = { loginLockedUntil: new Date(Date.now() + 15 * 60_000).toISOString() };
  const unlockedDetail = { loginLockedUntil: null };
  mocks.unlockEmployeeLogin.mockResolvedValue(unlockedDetail);
  mocks.getEmployee.mockReset();
  mocks.getEmployee.mockResolvedValueOnce(lockedDetail);
  const { useEmployeeCommands, useEmployeeDetail, useEmployeeSecurityEvents } = await import("@/features/employee-management/hooks/use-employee-management");
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => ({
    commands: useEmployeeCommands("tenant-a"),
    detail: useEmployeeDetail("tenant-a", "user-1"),
    log: useEmployeeSecurityEvents("tenant-a", "user-1"),
  }), { wrapper });
  await waitFor(() => expect(result.current.detail.data).toEqual(lockedDetail));
  await waitFor(() => expect(result.current.log.isSuccess).toBe(true));

  // A detail request already on its way, still carrying the old lock.
  let answerLate: (detail: unknown) => void = () => undefined;
  mocks.getEmployee.mockImplementationOnce(() => new Promise((resolve) => { answerLate = resolve; }));
  act(() => { void result.current.detail.refetch(); });
  await waitFor(() => expect(mocks.getEmployee).toHaveBeenCalledTimes(2));

  await act(() => result.current.commands.unlockLogin.mutateAsync({ userId: "user-1" }));
  await act(async () => {
    answerLate(lockedDetail);
    await new Promise((resolve) => setTimeout(resolve, 20)); // let the late answer reach the cache
  });

  expect(mocks.unlockEmployeeLogin).toHaveBeenCalledWith("user-1");
  expect(result.current.detail.data).toEqual(unlockedDetail);
  expect(mocks.getEmployee).toHaveBeenCalledTimes(2);
  expect(mocks.listEmployeeSecurityFeed).toHaveBeenCalledTimes(2);
  expect(invalidate.mock.calls.map(([filters]) => filters?.queryKey)).toEqual([
    ["employee-management", "tenant-a", "security-feed"],
  ]);
});

describe("login lock expiry", () => {
  const minute = 60_000;
  const locked = () => ({ loginLockedUntil: new Date(Date.now() + 15 * minute).toISOString() });

  beforeEach(() => {
    vi.useFakeTimers();
    mocks.getEmployee.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  const renderDetail = async () => {
    const { useEmployeeDetail } = await import("@/features/employee-management/hooks/use-employee-management");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const view = renderHook(({ userId }: { userId?: string }) => useEmployeeDetail("tenant-a", userId), { wrapper, initialProps: { userId: "user-1" } as { userId?: string } });
    await act(() => vi.advanceTimersByTimeAsync(0));
    return view;
  };
  const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

  test("asks the server again when the lock expires, then stops", async () => {
    mocks.getEmployee.mockResolvedValueOnce(locked()).mockResolvedValue({ loginLockedUntil: null });
    const { result } = await renderDetail();
    expect(mocks.getEmployee).toHaveBeenCalledTimes(1);

    await advance(15 * minute - 1_000);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(1);

    await advance(3_000);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(2);
    expect(result.current.data?.loginLockedUntil).toBeNull();

    await advance(60 * minute);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(2);
  });

  test.each([
    ["the drawer unmounts", (view: Awaited<ReturnType<typeof renderDetail>>) => view.unmount()],
    ["the drawer closes", (view: Awaited<ReturnType<typeof renderDetail>>) => view.rerender({ userId: undefined })],
  ])("does not ask again after %s", async (_name, leave) => {
    mocks.getEmployee.mockResolvedValue(locked());
    leave(await renderDetail());

    await advance(20 * minute);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(1);
  });

  test("shows a new lock when the drawer is reopened right away", async () => {
    const lock = locked();
    mocks.getEmployee.mockResolvedValueOnce({ loginLockedUntil: null }).mockResolvedValue(lock);
    const { result, rerender } = await renderDetail();

    rerender({ userId: undefined });
    await advance(5_000);
    rerender({ userId: "user-1" });
    await advance(0);

    expect(result.current.data?.loginLockedUntil).toBe(lock.loginLockedUntil);
  });

  test("stops asking when the refresh fails, and resumes after a successful one", async () => {
    mocks.getEmployee.mockResolvedValueOnce(locked()).mockRejectedValueOnce(new Error("not found"));
    const { result } = await renderDetail();
    await advance(15 * minute + 2_000);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(2);
    expect(result.current.isError).toBe(true);

    await advance(10 * minute);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(2);

    mocks.getEmployee.mockResolvedValueOnce(locked()).mockResolvedValue({ loginLockedUntil: null });
    await act(async () => { await result.current.refetch(); });
    expect(mocks.getEmployee).toHaveBeenCalledTimes(3);
    expect(result.current.data?.loginLockedUntil).not.toBeNull();
    await advance(15 * minute + 2_000);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(4);
    expect(result.current.data?.loginLockedUntil).toBeNull();
  });

  test("does not poll an account that is not locked", async () => {
    mocks.getEmployee.mockResolvedValue({ loginLockedUntil: null });
    await renderDetail();

    await advance(60 * minute);
    expect(mocks.getEmployee).toHaveBeenCalledTimes(1);
  });
});

describe("teacher type after an edit", () => {
  test("drops the cached people and teaching periods", async () => {
    mocks.updateEmployee.mockResolvedValue({});
    const { useEmployeeCommands } = await import("@/features/employee-management/hooks/use-employee-management");
    const client = new QueryClient();
    const teachers = ["employee-management", "tenant-a", "list", { role: "lms.instructor" }, "all-pages"];
    const periods = teachingKeys.periods({ teacherType: "VISITING" });
    client.setQueryData(teachers, []);
    client.setQueryData(periods, {});
    const wrapper = ({ children }: PropsWithChildren) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useEmployeeCommands("tenant-a"), { wrapper });
    await act(() => result.current.update.mutateAsync({ userId: "user-1", payload: {} }));
    expect([teachers, periods].map((key) => client.getQueryState(key)?.isInvalidated)).toEqual([true, true]);
  });

  test("a list row without a type is regular", () => {
    const list = mapEmployeeListDto({ users: [{ teacherType: "VISITING" }, {}], meta: {} } as Parameters<typeof mapEmployeeListDto>[0]);
    expect(list.users.map((u) => u.teacherType)).toEqual(["VISITING", "REGULAR"]);
  });
});
