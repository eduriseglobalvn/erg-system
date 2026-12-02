import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ apiRequest: vi.fn(), success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api-client")>()),
  apiRequest: mocks.apiRequest,
}));
vi.mock("sonner", () => ({ toast: { success: mocks.success, error: mocks.error } }));

import { formatTimeVi } from "@/domain/formatters/format-date";
import { StudentLoginUnlock } from "./student-login-unlock";

function renderUnlock() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <StudentLoginUnlock classId="c1" portal="lms" studentId="stu-1" />
    </QueryClientProvider>,
  );
}

describe("student login unlock", () => {
  beforeEach(() => {
    mocks.apiRequest.mockReset();
    mocks.success.mockReset();
    mocks.error.mockReset();
  });

  it("shows until when the student is locked and unlocks on request", async () => {
    const until = "2026-12-02T08:45:00Z";
    mocks.apiRequest
      .mockResolvedValueOnce({ studentId: "stu-1", locked: true, lockedUntil: until })
      .mockResolvedValueOnce({ studentId: "stu-1", locked: false, lockedUntil: null });
    renderUnlock();

    expect(await screen.findByText(new RegExp(`Đang bị khóa đến ${formatTimeVi(until)}`))).toBeTruthy();
    expect(mocks.apiRequest).toHaveBeenNthCalledWith(1, "/api/v1/lms/classes/c1/students/stu-1/login-lock", { portal: "lms" });

    fireEvent.click(screen.getByRole("button", { name: "Mở khóa đăng nhập" }));

    await waitFor(() => expect(mocks.success).toHaveBeenCalled());
    expect(mocks.apiRequest).toHaveBeenNthCalledWith(2, "/api/v1/lms/classes/c1/students/stu-1/unlock", { method: "POST", portal: "lms" });
    await waitFor(() => expect(screen.queryByText(/Đang bị khóa/)).toBeNull());
  });

  it("shows no notice when not locked and a toast when unlocking fails", async () => {
    mocks.apiRequest
      .mockResolvedValueOnce({ studentId: "stu-1", locked: false })
      .mockRejectedValueOnce(new Error("forbidden"));
    renderUnlock();

    await waitFor(() => expect(mocks.apiRequest).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Đang bị khóa/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Mở khóa đăng nhập" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
  });
});
