import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useCompanySettings, useSaveCompanySettings, useSaveShift } from "./timekeeping-config-query";

const api = vi.hoisted(() => ({ companySettings: vi.fn(), saveShift: vi.fn(), saveCompanySettings: vi.fn() }));
vi.mock("./timekeeping-admin-api", () => ({ timekeepingAdminApi: api }));

// What the save changes, and two things it does not.
const CHANGED = [["timekeeping", "today"], ["timekeeping", "month", "2027-04"], ["timekeeping", "admin", "timesheet", "all", {}]];
const UNTOUCHED = [["timekeeping", "requests", "mine", "all"], ["timekeeping", "approvals", "count"]];

describe("saving a shift or the policy", () => {
  beforeEach(() => {
    api.saveShift.mockResolvedValue({});
    api.saveCompanySettings.mockResolvedValue({ policy: { updatedAt: "new" } });
  });

  it("is not undone by a read that was already running", async () => {
    let answer: (value: unknown) => void = () => {};
    api.companySettings.mockReturnValue(new Promise((resolve) => { answer = resolve; }));
    const client = new QueryClient();
    const { result } = renderHook(() => ({ read: useCompanySettings(), save: useSaveCompanySettings() }), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
    await waitFor(() => expect(api.companySettings).toHaveBeenCalled());
    await result.current.save.mutateAsync({} as never);
    answer({ policy: { updatedAt: "old" } });
    await new Promise((done) => setTimeout(done, 20));
    expect(client.getQueryData(["timekeeping", "admin", "config", "company"])).toEqual({ policy: { updatedAt: "new" } });
  });

  it.each([["shift", useSaveShift], ["policy", useSaveCompanySettings]])("refetches today, the admin sheet and the month after a %s save", async (_, useSave) => {
    const client = new QueryClient();
    for (const key of [...CHANGED, ...UNTOUCHED]) client.setQueryData(key, {});
    const { result } = renderHook(() => useSave(), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
    await result.current.mutateAsync({ body: {} } as never);
    const stale = (key: unknown[]) => client.getQueryState(key)?.isInvalidated;
    expect(CHANGED.map(stale)).toEqual([true, true, true]);
    expect(UNTOUCHED.map(stale)).toEqual([false, false]);
  });
});
