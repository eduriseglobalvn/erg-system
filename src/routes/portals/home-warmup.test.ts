import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { homeLoaders, startHomeAfterSignIn, warmLikelyHome } from "@/routes/portals/home-warmup";

const policy = vi.hoisted(() => ({ prefetchNonEssential: true }));
vi.mock("@/lib/network-quality", () => ({ getAdaptiveLoadingPolicy: () => policy }));

const requests = vi.fn();
const loads = () => ({
  student: vi.spyOn(homeLoaders, "STUDENT").mockResolvedValue(undefined),
  teacher: vi.spyOn(homeLoaders, "TEACHER").mockResolvedValue(undefined),
  admin: vi.spyOn(homeLoaders, "ADMIN").mockResolvedValue(undefined),
  requests: vi.spyOn(homeLoaders, "studentRequests").mockResolvedValue({ startStudentHomeRequests: requests } as never),
});
let load: ReturnType<typeof loads>;

beforeEach(() => {
  vi.useFakeTimers();
  window.localStorage.clear();
  requests.mockClear();
  policy.prefetchNonEssential = true;
  load = loads();
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const settle = () => vi.advanceTimersByTimeAsync(1_500);

test("a device that never signed in gets the student home's code, a little after the sign-in page is up", async () => {
  warmLikelyHome(null);
  expect(load.student).not.toHaveBeenCalled();
  await settle();
  expect(load.student).toHaveBeenCalledTimes(1);
  expect(load.teacher).not.toHaveBeenCalled();
  // Code only: nobody is signed in, so no request may leave.
  expect(requests).not.toHaveBeenCalled();
});

test("the home of the last sign-in on this device is the one fetched, and a redirect in the address wins over it", async () => {
  startHomeAfterSignIn("/teacher?tab=home");
  await settle();
  expect(load.teacher).toHaveBeenCalledTimes(1);
  expect(requests).not.toHaveBeenCalled();

  warmLikelyHome(null);
  await settle();
  expect(load.teacher).toHaveBeenCalledTimes(2);
  expect(load.student).not.toHaveBeenCalled();

  warmLikelyHome("/admin/users");
  await settle();
  expect(load.admin).toHaveBeenCalledTimes(1);
});

test("a student's sign-in starts the home's requests at once", async () => {
  startHomeAfterSignIn("/student");
  await settle();
  expect(load.student).toHaveBeenCalledTimes(1);
  expect(requests).toHaveBeenCalledTimes(1);
  expect(window.localStorage.getItem("erg.home-hint")).toBe("STUDENT");
});

test("nothing is fetched on a saving or slow connection, or when the page is left before the wait is over", async () => {
  policy.prefetchNonEssential = false;
  warmLikelyHome(null);
  await settle();
  policy.prefetchNonEssential = true;
  warmLikelyHome(null)();
  await settle();
  expect(load.student).not.toHaveBeenCalled();
});

test("a destination outside the three homes is ignored, and a failed fetch is not an error", async () => {
  startHomeAfterSignIn("/onboarding");
  load.teacher.mockRejectedValue(new Error("offline"));
  startHomeAfterSignIn("/teacher");
  await settle();
  expect(window.localStorage.getItem("erg.home-hint")).toBe("TEACHER");
  expect(load.student).not.toHaveBeenCalled();
});
