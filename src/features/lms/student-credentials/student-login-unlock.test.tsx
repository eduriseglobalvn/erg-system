import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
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
    await waitFor(() => expect(screen.queryByRole("button", { name: "Mở khóa đăng nhập" })).toBeNull());
    expect(screen.queryByText(/Đang bị khóa/)).toBeNull();
  });

  it("shows nothing while loading, and nothing once the account is known not to be locked", async () => {
    let answer = (_value: object) => {};
    mocks.apiRequest.mockImplementationOnce(() => new Promise((resolve) => { answer = resolve; }));
    const { container } = renderUnlock();
    expect(container.textContent).toBe("");

    await act(async () => answer({ studentId: "stu-1", locked: false, disabled: false }));
    expect(container.textContent).toBe("");
  });

  it("offers to unlock an account the teacher locked, with a toast when that fails", async () => {
    mocks.apiRequest
      .mockResolvedValueOnce({ studentId: "stu-1", locked: false, disabled: true })
      .mockRejectedValueOnce(new Error("forbidden"));
    renderUnlock();

    expect(await screen.findByText(/đang bị giáo viên khóa/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mở khóa đăng nhập" }));
    await waitFor(() => expect(mocks.error).toHaveBeenCalled());
  });

  it("asks again every 30 seconds, and keeps the button when that fails over an old «not locked»", async () => {
    vi.useFakeTimers();
    try {
      mocks.apiRequest
        .mockResolvedValueOnce({ studentId: "stu-1", locked: false })
        .mockResolvedValueOnce({ studentId: "stu-1", locked: true, lockedUntil: null })
        .mockResolvedValueOnce({ studentId: "stu-1", locked: false })
        .mockRejectedValue(new Error("offline"));
      renderUnlock();
      const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
      await wait(100);
      expect(screen.queryByRole("button")).toBeNull();

      await wait(30_100);
      expect(screen.getByText(/Đang bị khóa/)).toBeTruthy();

      await wait(30_100);
      expect(screen.queryByRole("button")).toBeNull();
      await wait(30_100);
      expect(screen.getByRole("button", { name: "Mở khóa đăng nhập" })).toBeTruthy();
    } finally {
      vi.useRealTimers();
    }
  });

  it("keeps the button when the lock state could not be loaded", async () => {
    mocks.apiRequest.mockRejectedValue(new Error("offline"));
    renderUnlock();

    expect(await screen.findByRole("button", { name: "Mở khóa đăng nhập" })).toBeTruthy();
  });
});
