import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useAssignableRoles, useEmployeeRoleOptions } from "@/features/employee-management/hooks/use-employee-management";
import { useCalendarMain } from "@/features/teaching-calendar/components/main/use-calendar-main";
import { useCanChangeSlot } from "@/features/teaching-calendar/components/slot-change/use-can-change-slot";
import { useReminderNow } from "@/features/timekeeping/admin/use-punch-remind";
import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { createMyAccessView } from "@/platform/auth/access/my-access";
import { centreAccess, moneyReaderAccess, viewOnlySchoolAccess } from "@/test/fixtures/my-access-fixtures";

/** Pages must not ask for what the signed-in person may not have: the server would answer 403 on every visit. */
const viewer = vi.hoisted(() => ({ access: null as MyAccess | null }));
vi.mock("@/platform/auth/access/my-access", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/platform/auth/access/my-access")>();
  return { ...real, useMyAccess: () => real.createMyAccessView(viewer.access, {}) };
});
const api = vi.hoisted(() => ({ assignable: vi.fn(), batches: vi.fn(), clock: vi.fn(), roles: vi.fn(), schools: [] as string[] }));
vi.mock("@/features/rbac/api/rbac-api", async (actual) => ({ ...(await actual<object>()), listAssignableRoles: api.assignable }));
vi.mock("@/features/access-management/api/access-management-api", async (actual) => ({ ...(await actual<object>()), listRoles: api.roles }));
vi.mock("@/features/teaching-calendar/api/teaching-calendar-workspace-query-api", async (actual) => ({ ...(await actual<object>()), loadLcmsTeachingCalendarWorkspace: async () => ({ events: [], permissions: {} }) }));
vi.mock("@/features/teaching-calendar/api/teaching-calendar-batch-api", async (actual) => ({ ...(await actual<object>()), loadTeachingScheduleBatches: api.batches }));
vi.mock("@/features/teaching-calendar/api/teaching-calendar-overview-api", async (actual) => ({
  ...(await actual<object>()),
  loadTeachingOverviewSchools: async () => ({ items: api.schools.map((schoolId) => ({ schoolId, schoolShortName: schoolId })) }),
  loadTeachingOverviewTeachers: async () => ({ items: [] }),
}));
vi.mock("@/features/timekeeping/api/timekeeping-api", async (actual) => ({ ...(await actual<object>()), timekeepingApi: { clock: api.clock } }));

const everything: MyAccess = { ...centreAccess, permissions: ["*"] };
const asksForBoth: [string, MyAccess | null][] = [["an account manager", centreAccess], ["a full administrator", everything], ["an unknown answer", null]];

function run<T>(hook: () => T) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(hook, { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
}
const settle = () => act(() => new Promise((resolve) => { setTimeout(resolve, 20); }));

beforeEach(() => {
  viewer.access = null;
  api.schools = ["s1", "s2"];
  for (const call of [api.assignable, api.roles]) call.mockReset().mockResolvedValue([]);
  api.batches.mockReset().mockResolvedValue({ items: [] });
  api.clock.mockReset().mockResolvedValue({ serverTime: new Date().toISOString() });
});

describe("mayRead", () => {
  it("needs any one of the permissions, and hides nothing while the answer is missing", () => {
    const view = createMyAccessView(moneyReaderAccess, {});
    expect(view.mayRead("users.read")).toBe(false);
    expect(view.mayRead("users.read", "ams.read")).toBe(true);
    expect(createMyAccessView(null, {}).mayRead("users.read")).toBe(true);
    expect(createMyAccessView(everything, {}).mayRead("users.read")).toBe(true);
  });
});

describe("staff list", () => {
  const useBoth = () => { useAssignableRoles(); useEmployeeRoleOptions("t"); };

  it("asks for roles only when the viewer may manage accounts or read roles", async () => {
    viewer.access = viewOnlySchoolAccess;
    run(useBoth);
    await settle();
    expect(api.assignable).not.toHaveBeenCalled();
    expect(api.roles).not.toHaveBeenCalled();
  });

  it.each(asksForBoth)("asks for both as %s", async (_name, access) => {
    viewer.access = access;
    run(useBoth);
    await waitFor(() => expect(api.assignable).toHaveBeenCalledTimes(1));
    expect(api.roles).toHaveBeenCalledTimes(1);
  });
});

describe("timetable drafts", () => {
  const ask = async (access: MyAccess | null, schools: string[]) => {
    viewer.access = access;
    api.schools = schools;
    const view = run(useCalendarMain);
    await waitFor(() => expect(view.result.current.schoolOptions).toHaveLength(schools.length));
    await settle();
    return view;
  };

  it("are not asked for by someone who only looks at the timetable, even at one school", async () => {
    await ask(moneyReaderAccess, ["s1"]);
    expect(api.batches).not.toHaveBeenCalled();
  });

  it("are asked for with the school once one school is in view: the server refuses the question without it", async () => {
    const { result } = await ask(centreAccess, ["s1", "s2"]);
    expect(api.batches).not.toHaveBeenCalled();
    act(() => result.current.setSchoolIds(["s2"]));
    await waitFor(() => expect(api.batches).toHaveBeenCalledTimes(1));
    expect(api.batches).toHaveBeenCalledWith(expect.objectContaining({ schoolId: "s2", status: "DRAFT" }), expect.anything());
  });

  it("need no choice when the viewer has one school only", async () => {
    await ask(centreAccess, ["s1"]);
    expect(api.batches).toHaveBeenCalledWith(expect.objectContaining({ schoolId: "s1" }), expect.anything());
  });

  it("of every school are asked for by a full administrator, as before", async () => {
    await ask(everything, ["s1", "s2"]);
    expect(api.batches).toHaveBeenCalledTimes(1);
    expect(api.batches.mock.calls[0][0]).not.toHaveProperty("schoolId");
  });
});

it("moving a published period needs `configure`; a draft or an empty cell needs `edit`", () => {
  const can = (buttons: string[]) => {
    viewer.access = { ...centreAccess, buttons: { "admin.schedule": buttons } };
    const allowed = run(useCanChangeSlot).result.current;
    return [allowed({ status: "PUBLISHED" }), allowed({ status: "DRAFT" }), allowed(null)];
  };
  expect(can(["edit"])).toEqual([false, true, true]);
  expect(can(["configure"])).toEqual([true, false, false]);
  expect(can([])).toEqual([false, false, false]);
});

it("the punch clock is only measured for people who punch", async () => {
  viewer.access = { ...moneyReaderAccess, permissions: ["timekeeping.read"] };
  const { result } = run(useReminderNow);
  await settle();
  expect(api.clock).not.toHaveBeenCalled();
  expect(Math.abs(result.current.getTime() - Date.now())).toBeLessThan(5_000);
  viewer.access = moneyReaderAccess;
  run(useReminderNow);
  await waitFor(() => expect(api.clock).toHaveBeenCalledTimes(1));
});
