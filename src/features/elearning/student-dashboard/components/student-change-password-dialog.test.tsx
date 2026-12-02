import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ change: vi.fn(), success: vi.fn() }));
vi.mock("@/platform/auth/api/account-security-api", () => ({ changeMyPassword: mocks.change }));
vi.mock("sonner", () => ({ toast: { success: mocks.success } }));

import { StudentChangePasswordDialog, studentPasswordError } from "./student-change-password-dialog";

function fill(current: string, next: string, confirm: string) {
  fireEvent.change(screen.getByLabelText("Mật khẩu hiện tại"), { target: { value: current } });
  fireEvent.change(screen.getByLabelText("Mật khẩu mới"), { target: { value: next } });
  fireEvent.change(screen.getByLabelText("Nhập lại mật khẩu mới"), { target: { value: confirm } });
  fireEvent.click(screen.getByRole("button", { name: "Đổi mật khẩu" }));
}

describe("student change password", () => {
  beforeEach(() => {
    mocks.change.mockReset();
    mocks.success.mockReset();
  });

  it("asks only for 6 characters and a matching confirmation", () => {
    expect(studentPasswordError("", "123456", "123456")).toBe("Em nhập mật khẩu hiện tại.");
    expect(studentPasswordError("old", "12345", "12345")).toBe("Mật khẩu mới cần có ít nhất 6 ký tự.");
    expect(studentPasswordError("old", "      ", "      ")).toBe("Mật khẩu mới cần có ít nhất 6 ký tự.");
    expect(studentPasswordError("old", "123456", "123457")).toBe("Hai lần nhập mật khẩu mới chưa giống nhau.");
    expect(studentPasswordError("old", "123456", "123456")).toBe("");
  });

  it("sends the change with the student session and closes on success", async () => {
    mocks.change.mockResolvedValueOnce({ revokedSessions: 1 });
    const onClose = vi.fn();
    render(<StudentChangePasswordDialog open onClose={onClose} />);

    fill("hs0001", "123456", "123456");

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(mocks.change).toHaveBeenCalledWith({ currentPassword: "hs0001", newPassword: "123456" }, "elearning");
    expect(mocks.success).toHaveBeenCalled();
  });

  it("shows a Vietnamese message for a wrong current password and stays open", async () => {
    mocks.change.mockRejectedValueOnce(new Error("invalid old password"));
    const onClose = vi.fn();
    render(<StudentChangePasswordDialog open onClose={onClose} />);

    fill("sai", "123456", "123456");

    expect(await screen.findByText("Mật khẩu hiện tại chưa đúng.")).toBeTruthy();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("does not call the server when the confirmation differs", () => {
    render(<StudentChangePasswordDialog open onClose={vi.fn()} />);
    fill("hs0001", "123456", "654321");
    expect(screen.getByText("Hai lần nhập mật khẩu mới chưa giống nhau.")).toBeTruthy();
    expect(mocks.change).not.toHaveBeenCalled();
  });
});
