import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ProfileFormPanel, SecurityPanel } from "@/features/profile/components/profile-panels";
import { EMPTY_PASSWORD_FORM, EMPTY_PROFILE_FORM } from "@/features/profile/types/profile-types";
import type { TeacherAccount } from "@/platform/auth/types/auth-types";

function renderPanel(showWorkRoleFields: boolean) {
  return render(
    <ProfileFormPanel
      account={null}
      form={EMPTY_PROFILE_FORM}
      isSaving={false}
      notice={null}
      showWorkRoleFields={showWorkRoleFields}
      onSave={vi.fn()}
      onUpdate={vi.fn()}
    />,
  );
}

const googleAccount = {
  id: "t1",
  email: "gv@erg.edu.vn",
  fullName: "Giáo viên",
  role: "teacher",
  provider: "google",
  status: "ACTIVE",
  department: "ERG",
  title: "Giáo viên",
  features: [],
  createdAt: "2026-01-01T00:00:00Z",
  lastLoginAt: null,
} satisfies TeacherAccount;

function renderSecurity(canChangePassword: boolean) {
  return render(
    <SecurityPanel
      account={googleAccount}
      canChangePassword={canChangePassword}
      form={EMPTY_PASSWORD_FORM}
      isSaving={false}
      notice={null}
      onChangePassword={vi.fn()}
      onTogglePasswords={vi.fn()}
      onUpdate={vi.fn()}
      passwordScore={0}
      showPasswords={false}
    />,
  );
}

describe("ProfileFormPanel", () => {
  it("renders exactly one save button", () => {
    renderPanel(true);
    expect(screen.getAllByRole("button", { name: "Lưu hồ sơ" })).toHaveLength(1);
  });

  it("hides the staff-only fields for students", () => {
    renderPanel(false);
    expect(screen.queryByLabelText("Bộ phận")).toBeNull();
    expect(screen.queryByLabelText("Chức danh")).toBeNull();
  });

  it("shows the staff fields for staff", () => {
    renderPanel(true);
    expect(screen.getByLabelText("Bộ phận")).toBeInTheDocument();
    expect(screen.getByLabelText("Chức danh")).toBeInTheDocument();
  });

  it("gives every input a visible, associated label", () => {
    renderPanel(true);
    for (const label of ["Họ và tên", "Số điện thoại", "Email đăng nhập", "Bộ phận", "Chức danh", "Giới thiệu ngắn"]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
  });

  it("shows the login email as read-only", () => {
    renderPanel(true);
    expect(screen.getByLabelText("Email đăng nhập")).toHaveAttribute("readonly");
  });
});

describe("SecurityPanel", () => {
  it("locks the password form for linked-provider accounts and explains why", () => {
    renderSecurity(false);
    expect(screen.getByRole("button", { name: "Đổi mật khẩu" })).toBeDisabled();
    expect(screen.getByLabelText("Mật khẩu hiện tại")).toBeDisabled();
    expect(screen.getByText(/mật khẩu được quản lý ở nơi đó/)).toBeInTheDocument();
  });

  it("enables the single change-password action for password accounts", () => {
    renderSecurity(true);
    expect(screen.getAllByRole("button", { name: "Đổi mật khẩu" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Đổi mật khẩu" })).toBeEnabled();
  });

  it("shows session facts in Vietnamese instead of raw codes", () => {
    renderSecurity(true);
    expect(screen.getByText("Đang hoạt động")).toBeInTheDocument();
    expect(screen.queryByText("ACTIVE")).toBeNull();
    expect(screen.queryByText("google")).toBeNull();
  });
});
