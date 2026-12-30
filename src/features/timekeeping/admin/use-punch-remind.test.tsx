import { onlineManager, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { adminKeys } from "../api/timekeeping-admin-query";
import { usePunchRemind } from "./use-punch-remind";

const h = vi.hoisted(() => ({ api: { remind: vi.fn() }, success: vi.fn(), error: vi.fn() }));
vi.mock("../api/timekeeping-admin-api", () => ({ timekeepingAdminApi: h.api }));
vi.mock("sonner", () => ({ toast: { success: h.success, error: h.error } }));

const FAILED = "Chưa nhắc được An. Người này hiện không cần chấm vào hoặc không nhận được thông báo.";

function setup() {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  // two hooks on one client: the reminder list and the roster show the same person
  const { result } = renderHook(() => [usePunchRemind(), usePunchRemind()], { wrapper });
  return { result, invalidate };
}

afterEach(() => { vi.clearAllMocks(); onlineManager.setOnline(true); });

describe("usePunchRemind", () => {
  it("gives every press its own key", async () => {
    h.api.remind.mockResolvedValue({ sent: 1, skipped: 0 });
    const { result } = setup();
    act(() => result.current[0].remind("a", "An"));
    await waitFor(() => expect(h.success).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(result.current[0].isPending("a")).toBe(false));
    act(() => result.current[0].remind("a", "An"));
    await waitFor(() => expect(h.api.remind).toHaveBeenCalledTimes(2));
    const [first, second] = h.api.remind.mock.calls;
    expect(first[0]).toEqual(["a"]);
    expect(first[1]).not.toBe(second[1]);
    expect(first[1].length).toBeLessThanOrEqual(64);
  });

  it("locks only the person being sent, in every list, and ignores a double press", async () => {
    h.api.remind.mockReturnValue(new Promise(() => undefined));
    const { result } = setup();
    act(() => { result.current[0].remind("a", "An"); result.current[0].remind("a", "An"); });
    act(() => result.current[1].remind("a", "An"));
    await waitFor(() => expect(result.current[1].isPending("a")).toBe(true));
    expect(result.current[0].isPending("b")).toBe(false);
    expect(h.api.remind).toHaveBeenCalledTimes(1);
  });

  it("fails at once when offline instead of sending later", async () => {
    onlineManager.setOnline(false);
    h.api.remind.mockRejectedValue(new TypeError("Failed to fetch"));
    const { result } = setup();
    act(() => result.current[0].remind("a", "An"));
    await waitFor(() => expect(h.error).toHaveBeenCalled());
    expect(h.api.remind).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["sent", () => h.api.remind.mockResolvedValue({ sent: 1, skipped: 0 }), h.success, "Đã nhắc An"],
    ["nobody received it", () => h.api.remind.mockResolvedValue({ sent: 0, skipped: 1 }), h.error, FAILED],
    ["no network", () => h.api.remind.mockRejectedValue(new TypeError("Failed to fetch")), h.error, expect.any(String)],
  ])("says what happened and reloads the board: %s", async (_, answer, toast, message) => {
    answer();
    const { result, invalidate } = setup();
    act(() => result.current[0].remind("a", "An"));
    await waitFor(() => expect(toast).toHaveBeenCalledWith(message));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: adminKeys.todayRoot });
  });
});
