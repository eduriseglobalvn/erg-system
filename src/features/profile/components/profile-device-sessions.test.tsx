import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: mocks.apiRequest,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));

import { DeviceSessionsCard, groupDevices } from "./profile-device-sessions";

const session = (over: object) => ({ sessionId: "s", current: false, revoked: false, ...over });

describe("device sessions card", () => {
  beforeEach(() => mocks.apiRequest.mockReset());

  it("groups live sessions per device, this device first, and drops revoked or expired ones", () => {
    const devices = groupDevices([
      session({ sessionId: "a1", deviceId: "phone", deviceName: "iPhone", lastSeenAt: "2026-12-10T08:00:00Z" }),
      session({ sessionId: "a2", deviceId: "phone", lastSeenAt: "2026-12-10T09:00:00Z" }),
      session({ sessionId: "b", deviceId: "pc", deviceName: "PC trường", current: true }),
      session({ sessionId: "c", deviceId: "old", revoked: true }),
      session({ sessionId: "d", deviceId: "gone", expiresAt: "2026-12-01T00:00:00Z" }),
    ], Date.parse("2026-12-10T10:00:00Z"));
    expect(devices.map((device) => [device.key, device.sessionIds, device.lastSeenAt ?? null])).toEqual([
      ["pc", ["b"], null],
      ["phone", ["a1", "a2"], "2026-12-10T09:00:00Z"],
    ]);
  });

  it("shortens a raw User-Agent to browser and system, and keeps a name the device gave itself", () => {
    const names = groupDevices([
      session({ sessionId: "a", deviceId: "pc", deviceName: "Win32 - Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36" }),
      session({ sessionId: "b", deviceId: "phone", deviceName: "iPhone" }),
    ]).map((device) => device.name);
    expect(names.sort()).toEqual(["Chrome · Windows", "iPhone"]);
  });

  it("signs out one device, or every device but this one", async () => {
    mocks.apiRequest.mockImplementation((path: unknown) =>
      String(path).endsWith("/users/me/sessions")
        ? Promise.resolve({ items: [session({ sessionId: "b", deviceId: "pc", deviceName: "PC trường", current: true }), session({ sessionId: "a1", deviceId: "phone", deviceName: "iPhone" })] })
        : Promise.resolve({ revokedSessions: 1 }));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><DeviceSessionsCard accountId="u1" /></QueryClientProvider>);

    expect(await screen.findByText("iPhone")).toBeTruthy();
    expect(screen.getByText("Thiết bị này")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất thiết bị này" }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith("/api/v1/users/me/sessions/a1", { method: "DELETE", portal: "lms" }));

    fireEvent.click(screen.getByRole("button", { name: "Đăng xuất tất cả thiết bị khác" }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledWith("/api/v1/auth/logout-others", { method: "POST" }));
  });
});
