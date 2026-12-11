import { fireEvent, render as renderWithoutQuery, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  account: {
    id: "teacher-1",
    fullName: "Nguyễn An",
    email: "teacher@erg.edu.vn",
    phone: "",
    role: "teacher",
    title: "Giáo viên",
    status: "ACTIVE",
    lifecycle: { recoveryEmailMasked: "r***@erg.edu.vn", recoveryEmailVerified: true },
  },
  session: {
    permissions: ["lms.grade.read", "account.self.update", "account.self.password.change"],
    deniedPermissions: [],
  },
  updateProfile: vi.fn(),
  requestRecovery: vi.fn(),
  verifyRecovery: vi.fn(),
  changePassword: vi.fn(),
  saveCurrentAccount: vi.fn(),
  signOut: vi.fn(),
  fetchPreferences: vi.fn(),
  updatePreferences: vi.fn(),
}));

vi.mock("@/platform/auth/api/account-security-api", () => ({
  updateMyTeacherProfile: mocks.updateProfile,
  requestRecoveryEmailChallenge: mocks.requestRecovery,
  verifyRecoveryEmailChallenge: mocks.verifyRecovery,
  changeMyPassword: mocks.changePassword,
  fetchMyAvatarUrl: () => Promise.resolve(null),
  uploadMyAvatar: vi.fn(),
  removeMyAvatar: vi.fn(),
}));

vi.mock("@/platform/auth/api/auth-storage", () => ({
  getAuthScope: () => ({ session: { accountId: "teacher-1" } }),
  logoutAccount: vi.fn(),
  saveCurrentAccount: mocks.saveCurrentAccount,
}));

vi.mock("@/platform/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({
    account: mocks.account,
    session: mocks.session,
    actions: { signOut: mocks.signOut },
  }),
}));

vi.mock("@/features/lms/mobile/hooks/use-pwa-notifications", () => ({
  usePwaNotifications: () => ({ busy: false, enableNotifications: vi.fn(), error: null, state: "enabled" }),
}));

vi.mock("@/features/notifications/api/notification-feed-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  fetchNotificationPreferences: mocks.fetchPreferences,
  updateNotificationPreferences: mocks.updatePreferences,
}));

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactElement } from "react";
import { LmsAccountPage } from "@/features/lms/components/lms-account-page";

function render(ui: ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderWithoutQuery(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("LMS account self-service", () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => {
      if (vi.isMockFunction(mock)) mock.mockReset();
    });
    mocks.fetchPreferences.mockResolvedValue([]);
  });

  test("saves a push switch at once and rolls it back with a toast when the save fails", async () => {
    mocks.updatePreferences.mockRejectedValueOnce(new Error("offline"));
    render(<LmsAccountPage onLoginLogs={vi.fn()} onSignedOut={vi.fn()} />);

    expect(screen.getByText("Đã bật thông báo trên thiết bị này.")).toBeInTheDocument();
    const support = await screen.findByLabelText(/^Học sinh cần hỗ trợ/);
    expect(support).toBeChecked();
    fireEvent.click(support);

    await waitFor(() => expect(mocks.updatePreferences).toHaveBeenCalledWith({
      portal: "lms",
      preferences: [{ eventType: "SUPPORT_NEEDED_LOW_SCORE", pushEnabled: false, inboxEnabled: true, emailEnabled: false }],
    }));
    await waitFor(() => expect(screen.getByLabelText(/^Học sinh cần hỗ trợ/)).toBeChecked());
  });

  test("a preset switches every topic in one save", async () => {
    let saved: unknown[] = [];
    mocks.fetchPreferences.mockImplementation(async () => saved);
    mocks.updatePreferences.mockImplementation(async ({ preferences }) => (saved = preferences));
    render(<LmsAccountPage onLoginLogs={vi.fn()} onSignedOut={vi.fn()} />);

    fireEvent.click(await screen.findByRole("button", { name: "Chỉ hộp thư" }));

    await waitFor(() => expect(screen.getByRole("button", { name: "Chỉ hộp thư" })).toHaveAttribute("aria-pressed", "true"));
    expect(mocks.updatePreferences).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText(/^Hộp thư/)).toBeChecked();
    expect(screen.getByLabelText(/^Nộp bài trễ hạn/)).not.toBeChecked();
  });

  test("updates the phone through the account security API", async () => {
    mocks.updateProfile.mockResolvedValueOnce({ id: "teacher-1", fullName: "Nguyễn An", phone: "0909000111" });
    render(<LmsAccountPage onLoginLogs={vi.fn()} onSignedOut={vi.fn()} />);

    expect(screen.getByText("Chưa cập nhật")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cập nhật số điện thoại" }));
    fireEvent.change(screen.getByLabelText("Số điện thoại"), { target: { value: "0909000111" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu số điện thoại" }));

    await waitFor(() => expect(mocks.updateProfile).toHaveBeenCalledWith({ fullName: "Nguyễn An", phone: "0909000111" }));
    expect(mocks.saveCurrentAccount).toHaveBeenCalled();
  });

  test("changes the password through the account security API", async () => {
    mocks.changePassword.mockResolvedValueOnce({ revokedSessions: 1 });
    render(<LmsAccountPage onLoginLogs={vi.fn()} onSignedOut={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));
    fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: "CurrentPassword@1" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu mới"), { target: { value: "NewPassword@123" } });
    fireEvent.change(screen.getByLabelText("Xác nhận mật khẩu mới"), { target: { value: "NewPassword@123" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu mật khẩu mới" }));

    await waitFor(() => expect(mocks.changePassword).toHaveBeenCalledWith({ currentPassword: "CurrentPassword@1", newPassword: "NewPassword@123" }));
  });

  test("renders capabilities from effective permissions instead of hard-coded badges", () => {
    render(<LmsAccountPage onLoginLogs={vi.fn()} onSignedOut={vi.fn()} />);

    expect(screen.getByText("Bảng điểm")).toBeInTheDocument();
    expect(screen.queryByText("Điểm danh")).not.toBeInTheDocument();
    expect(screen.queryByText("Bài tập")).not.toBeInTheDocument();
  });
});
