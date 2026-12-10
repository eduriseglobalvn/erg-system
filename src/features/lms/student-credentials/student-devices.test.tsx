import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: mocks.apiRequest,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));

import { StudentDevices } from "./student-devices";

const devices = (list: object[]) => ({ studentId: "stu-1", limit: 4, devices: list });

function renderDevices() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StudentDevices classId="c1" portal="lms" studentId="stu-1" />
    </QueryClientProvider>,
  );
}

describe("student devices", () => {
  beforeEach(() => {
    mocks.apiRequest.mockReset();
    mocks.success.mockReset();
  });

  it("approves a refused device and removes a signed-in one", async () => {
    mocks.apiRequest
      .mockResolvedValueOnce(devices([
        { deviceId: "d1", deviceName: "iPhone", status: "ACTIVE", lastActiveAt: "2026-12-10T08:00:00Z" },
        { deviceId: "d5", deviceName: "Máy nhà bạn", status: "PENDING" },
      ]))
      .mockResolvedValueOnce(devices([{ deviceId: "d1", deviceName: "iPhone", status: "ACTIVE" }, { deviceId: "d5", deviceName: "Máy nhà bạn", status: "APPROVED" }]))
      .mockResolvedValueOnce(devices([{ deviceId: "d5", deviceName: "Máy nhà bạn", status: "APPROVED" }]));
    renderDevices();

    expect(await screen.findByText("Thiết bị đăng nhập (1/4)")).toBeTruthy();
    expect(screen.getByText(/Chờ duyệt/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Duyệt" }));
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenNthCalledWith(2, "/api/v1/lms/classes/c1/students/stu-1/devices/d5/approve", { method: "POST", portal: "lms" }));
    expect(await screen.findByText(/Đã duyệt, chờ học sinh đăng nhập/)).toBeTruthy();

    fireEvent.click(screen.getAllByRole("button", { name: "Gỡ" })[0]!);
    await waitFor(() => expect(mocks.apiRequest).toHaveBeenNthCalledWith(3, "/api/v1/lms/classes/c1/students/stu-1/devices/d1", { method: "DELETE", portal: "lms" }));
    await waitFor(() => expect(screen.queryByText("iPhone")).toBeNull());
  });
});
