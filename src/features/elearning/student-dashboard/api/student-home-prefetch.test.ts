import { beforeEach, expect, test, vi } from "vitest";

import { STUDENT_DASHBOARD_HEAD_START } from "@/features/elearning/student-dashboard/api/student-dashboard-query";
import { startStudentHomeRequests } from "@/features/elearning/student-dashboard/api/student-home-prefetch";
import { MY_PET_HEAD_START } from "@/features/elearning/student-pet/api/student-pet-api";
import { MY_WALLET_HEAD_START } from "@/features/elearning/student-pet/api/student-wallet-api";
import { MY_RANK_HEAD_START } from "@/features/elearning/student-tier/api/student-tier-api";
import { takeEarly } from "@/lib/query-head-start";

const mocks = vi.hoisted(() => ({
  viewer: vi.fn(),
  hasApiBase: vi.fn(() => true),
  dashboard: vi.fn(async () => ({ profile: { id: "student-a" } })),
  rank: vi.fn(async () => ({ tier: "SILVER" })),
  pet: vi.fn(async (): Promise<unknown> => ({ species: "cat" })),
  wallet: vi.fn(async () => ({ coins: 3 })),
}));

vi.mock("@/platform/auth/api/elearning-viewer-session", () => ({ getCurrentElearningViewerSession: mocks.viewer }));
vi.mock("@/lib/api-client", async (original) => ({ ...(await original<typeof import("@/lib/api-client")>()), hasApiBase: mocks.hasApiBase }));
vi.mock("@/features/elearning/student-dashboard/api/student-dashboard-api", async (original) => ({
  ...(await original<typeof import("@/features/elearning/student-dashboard/api/student-dashboard-api")>()),
  loadStudentDashboardData: mocks.dashboard,
}));
vi.mock("@/features/elearning/student-tier/api/student-tier-api", () => ({ MY_RANK_HEAD_START: "student-rank", loadMyRank: mocks.rank }));
vi.mock("@/features/elearning/student-pet/api/student-pet-api", () => ({ MY_PET_HEAD_START: "student-pet", loadMyPet: mocks.pet }));
vi.mock("@/features/elearning/student-pet/api/student-wallet-api", () => ({ MY_WALLET_HEAD_START: "student-wallet", loadMyWallet: mocks.wallet }));

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));
const drain = () => [STUDENT_DASHBOARD_HEAD_START, MY_RANK_HEAD_START, MY_PET_HEAD_START, MY_WALLET_HEAD_START].map((name) => takeEarly(name, "nobody"));

beforeEach(() => {
  drain();
  for (const mock of Object.values(mocks)) mock.mockClear();
  mocks.viewer.mockReturnValue({ id: "student-a" });
  mocks.hasApiBase.mockReturnValue(true);
  mocks.pet.mockResolvedValue({ species: "cat" });
});

test("starts the home's requests for the signed-in account, the wallet only once there is a PET", async () => {
  startStudentHomeRequests();
  await settle();

  expect(mocks.dashboard).toHaveBeenCalledWith({ assignmentLimit: 50, tenantId: expect.any(String) });
  expect(mocks.rank).toHaveBeenCalledTimes(1);
  expect(mocks.pet).toHaveBeenCalledTimes(1);
  expect(mocks.wallet).toHaveBeenCalledTimes(1);
  await expect(takeEarly(MY_RANK_HEAD_START, "student-a")).resolves.toEqual({ tier: "SILVER" });
  await expect(takeEarly(MY_WALLET_HEAD_START, "student-a")).resolves.toEqual({ coins: 3 });
});

test("a second run while the first is waiting sends nothing, and no PET means no wallet request", async () => {
  mocks.pet.mockResolvedValue(null);
  startStudentHomeRequests();
  startStudentHomeRequests();
  await settle();

  expect(mocks.dashboard).toHaveBeenCalledTimes(1);
  expect(mocks.pet).toHaveBeenCalledTimes(1);
  expect(mocks.wallet).not.toHaveBeenCalled();
});

test("sends nothing when nobody is signed in or there is no API", async () => {
  mocks.viewer.mockReturnValue(null);
  startStudentHomeRequests();
  mocks.viewer.mockReturnValue({ id: "student-a" });
  mocks.hasApiBase.mockReturnValue(false);
  startStudentHomeRequests();
  await settle();

  expect(mocks.dashboard).not.toHaveBeenCalled();
  expect(mocks.rank).not.toHaveBeenCalled();
});

test("sends nothing once the cache knows the dashboard: a tab change or coming back to the home asks for nothing at mount", async () => {
  const { appQueryClient } = await import("@/lib/query-client");
  const { studentDashboardQueryOptions } = await import("@/features/elearning/student-dashboard/api/student-dashboard-query");
  const { getDefaultTenantId } = await import("@/lib/graphql-client");
  appQueryClient.setQueryData(studentDashboardQueryOptions({ accountId: "student-a", tenantId: getDefaultTenantId() }).queryKey, { profile: { id: "student-a" } });
  try {
    startStudentHomeRequests();
    await settle();
    expect(mocks.dashboard).not.toHaveBeenCalled();
    expect(mocks.pet).not.toHaveBeenCalled();
  } finally {
    appQueryClient.clear();
  }
});
