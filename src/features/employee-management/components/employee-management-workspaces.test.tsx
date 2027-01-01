import { beforeEach, describe, expect, test, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const hooks = vi.hoisted(() => ({
  useEmployees: vi.fn(),
  useEmployeeDetail: vi.fn(),
  useEmployeeSecurityEvents: vi.fn(),
  useEmployeeSecurityFeed: vi.fn(),
  useEmployeeRoleOptions: vi.fn(),
  useAssignableRoles: vi.fn(),
  useEmployeeCommands: vi.fn(),
  useEmployeeSchoolOptions: vi.fn(),
}));

vi.mock("@/features/employee-management/hooks/use-employee-management", () => hooks);

const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn(), warning: vi.fn() }));
vi.mock("sonner", () => ({ toast }));

const access = vi.hoisted(() => ({ platformAdmin: false }));
vi.mock("@/features/rbac/lib/can", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/rbac/lib/can")>()),
  isPlatformAdmin: () => access.platformAdmin,
}));

import { EmployeeListWorkspace } from "@/features/employee-management/components/employee-list-workspace";
import { EmployeeSecurityTimeline } from "@/features/employee-management/components/employee-security-timeline";
import { EmployeeAccessLogWorkspace } from "@/features/employee-management/components/employee-access-log-workspace";
import { EmployeeDetailDrawer } from "@/features/employee-management/components/employee-detail-drawer";

const emptyPeople = { data: { users: [], meta: { page: 1, limit: 20, total: 0, totalPages: 0 } }, isPending: false, isError: false };

describe("employee management workspace", () => {
  beforeEach(() => {
    hooks.useEmployeeDetail.mockReturnValue({ data: undefined, isPending: false, isError: false, refetch: vi.fn() });
    hooks.useEmployeeSecurityEvents.mockReturnValue({ data: { items: [] }, isPending: false, isError: false, refetch: vi.fn() });
    hooks.useEmployeeSecurityFeed.mockReturnValue({ data: { items: [], page: 1, limit: 50, total: 0, totalPages: 0 }, isPending: false, isError: false, refetch: vi.fn() });
    hooks.useEmployeeRoleOptions.mockReturnValue({ data: [{ id: "role-it", name: "it_operator" }], isPending: false, isError: false });
    hooks.useAssignableRoles.mockReturnValue({ data: [{ id: "role_pdt_operator", label: "Phòng đào tạo", code: "pdt_operator" }], isPending: false, isError: false });
    hooks.useEmployeeSchoolOptions.mockReturnValue({ schools: [], classes: [], isPending: false });
    const command = { mutateAsync: vi.fn(), isPending: false };
    hooks.useEmployeeCommands.mockReturnValue({ create: command, update: command, status: command, roles: command, resetCredential: command, revokeSession: command, purge: command });
  });

  test("renders employee identity roles status and last login from the server", () => {
    hooks.useEmployees.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        users: [{
          id: "user-1", email: "teacher@erg.edu.vn", fullName: "Teacher One", phone: "0909000000",
          status: "ACTIVE", roles: ["lms_teacher"], isProfileCompleted: true,
          last_login_at: "2026-07-15T08:00:00Z", createdAt: "2026-01-01T00:00:00Z",
          employeeCode: "GV-001", departmentId: "training", jobTitle: "Senior Teacher",
          scopes: ["SCHOOL:school-1"], activeDeviceCount: 2, activePlatforms: ["WEB_DESKTOP", "WEB_MOBILE"],
          riskCode: "RAPID_SESSION_REPLACEMENT", riskSeverity: "HIGH",
        }],
        meta: { page: 1, limit: 25, total: 1, totalPages: 1 },
      },
    });
    render(<EmployeeListWorkspace tenantId="tenant-1" />);

    expect(screen.getByText("Teacher One")).toBeInTheDocument();
    expect(screen.getByText("teacher@erg.edu.vn")).toBeInTheDocument();
    expect(screen.getByText("Đang hoạt động")).toBeInTheDocument();
    expect(screen.queryByText("ACTIVE")).not.toBeInTheDocument();
    expect(screen.queryByText("lms_teacher")).not.toBeInTheDocument();
    expect(screen.queryByText(/school-1/)).not.toBeInTheDocument();
    expect(screen.getByText("Trường học")).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Đăng nhập cuối" })).toBeInTheDocument();
  });

  test("quick assigns a real role group from the employee row", async () => {
    const roles = vi.fn().mockResolvedValue({});
    hooks.useEmployeeCommands.mockReturnValue({
      create: { mutateAsync: vi.fn(), isPending: false }, update: { mutateAsync: vi.fn(), isPending: false },
      status: { mutateAsync: vi.fn(), isPending: false }, roles: { mutateAsync: roles, isPending: false },
      resetCredential: { mutateAsync: vi.fn(), isPending: false }, revokeSession: { mutateAsync: vi.fn(), isPending: false }, purge: { mutateAsync: vi.fn(), isPending: false },
    });
    hooks.useEmployees.mockReturnValue({
      isPending: false, isError: false,
      data: { users: [{ id: "user-1", email: "teacher@erg.edu.vn", fullName: "Teacher One", status: "ACTIVE", roles: ["lms_teacher"], isProfileCompleted: true, createdAt: "2026-01-01T00:00:00Z" }], meta: { page: 1, limit: 25, total: 1, totalPages: 1 } },
    });

    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thao tác cho Teacher One" }));
    fireEvent.click(screen.getByText("Gán nhóm quyền"));
    fireEvent.mouseDown(screen.getByLabelText("Nhóm quyền"));
    fireEvent.click(screen.getByText("Phòng đào tạo"));
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận gán quyền" }));

    await waitFor(() => expect(roles).toHaveBeenCalledWith({ userId: "user-1", roles: ["lms_teacher", "pdt_operator"] }));
  });

  test("security timeline reads in Vietnamese without raw codes", () => {
    hooks.useEmployeeSecurityEvents.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [
        { id: "event-1", sourceType: "SECURITY_EVENT", eventType: "RAPID_SESSION_REPLACEMENT", severity: "HIGH", platform: "WEB_DESKTOP", portal: "ADMIN", result: "WARNING", riskCode: "RAPID_SESSION_REPLACEMENT", metadata: {}, occurredAt: "2026-07-15T08:05:00Z" },
        { id: "event-2", sourceType: "LOGIN_ATTEMPT", eventType: "LOGIN_SUCCESS", severity: "INFO", platform: "WEB_MOBILE", result: "SUCCESS", reason: "login_success", metadata: {}, occurredAt: "2026-07-15T08:04:00Z" },
        { id: "event-3", sourceType: "SECURITY_EVENT", eventType: "NEW_DEVICE_SIGN_IN", severity: "LOW", platform: "WEB_MOBILE", metadata: {}, occurredAt: "2026-07-15T08:03:00Z" },
      ] },
    });
    render(<EmployeeSecurityTimeline tenantId="tenant-1" userId="user-1" />);

    expect(screen.getByText("Đổi phiên đăng nhập liên tục trong thời gian ngắn")).toBeInTheDocument();
    expect(screen.getByText("Đăng nhập trên thiết bị mới")).toBeInTheDocument();
    expect(screen.getByText("Cổng quản trị")).toBeInTheDocument();
    expect(screen.getByText("Cảnh báo")).toBeInTheDocument();
    expect(screen.getByText("Thành công")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/RAPID_SESSION|NEW_DEVICE|WEB_(DESKTOP|MOBILE)|WARNING|LOW|login_success/);
  });

  test.each([
    ["EMPLOYEE_LOGIN_UNLOCKED", "Mở khoá đăng nhập cho nhân sự"],
    ["TEACHER_CREDENTIAL_RESET", "Đặt lại mật khẩu cho nhân sự"],
    ["TEACHER_INVITE_RESENT", "Gửi lại lời mời cho nhân sự"],
  ])("drawer timeline names %s in Vietnamese", (eventType, label) => {
    hooks.useEmployeeSecurityEvents.mockReturnValue({
      isPending: false,
      isError: false,
      data: { items: [{ id: "event-1", eventType, severity: "INFO", platform: "WEB_DESKTOP", result: "SUCCESS", riskCode: null, metadata: {}, occurredAt: "2026-07-15T08:05:00Z" }] },
    });
    render(<EmployeeSecurityTimeline tenantId="tenant-1" userId="user-1" />);

    expect(screen.getByText(label)).toBeInTheDocument();
  });

  test("access log shows localhost, a result on every row, one row per sign-in, and no machine reasons", () => {
    hooks.useEmployees.mockReturnValue(emptyPeople);
    hooks.useEmployeeSecurityFeed.mockReturnValue({
      isPending: false, isError: false,
      data: { page: 1, limit: 50, total: 2, totalPages: 1, items: [
        { id: "s1", sourceType: "SESSION", eventType: "SESSION_CREATED", tenantId: "t", userId: "u1", userName: "An", severity: "INFO", platform: "WEB_DESKTOP", result: "SUCCESS", ipAddress: null, metadata: {}, occurredAt: "2026-07-15T08:05:01Z" },
        { id: "e1", sourceType: "LOGIN_ATTEMPT", eventType: "LOGIN_SUCCESS", tenantId: "t", userId: "u1", userName: "An", severity: "INFO", platform: "WEB_DESKTOP", result: "SUCCESS", reason: "login_success", ipAddress: "0:0:0:0:0:0:0:1", metadata: { userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0 Safari/537.36" }, occurredAt: "2026-07-15T08:05:00Z" },
        { id: "e2", sourceType: "LOGIN_ATTEMPT", eventType: "LOGIN_FAILED", tenantId: "t", userId: "u1", userName: "An", severity: "INFO", platform: "WEB_DESKTOP", result: "FAILED", ipAddress: null, metadata: {}, occurredAt: "2026-07-15T08:06:00Z" },
      ] },
    });
    render(<EmployeeAccessLogWorkspace tenantId="tenant-1" />);
    expect(screen.getByText("localhost")).toBeInTheDocument();
    expect(screen.getByText("Chrome · Windows")).toBeInTheDocument();
    expect(screen.queryByText("0:0:0:0:0:0:0:1")).not.toBeInTheDocument();
    expect(screen.getByText("Thành công")).toBeInTheDocument();
    expect(screen.getByText("Thất bại")).toBeInTheDocument();
    expect(screen.queryByText("Mở phiên đăng nhập mới")).not.toBeInTheDocument();
    expect(screen.queryByText("login_success")).not.toBeInTheDocument();
  });

  test("access log error offers a retry", () => {
    const refetch = vi.fn();
    hooks.useEmployees.mockReturnValue(emptyPeople);
    hooks.useEmployeeSecurityFeed.mockReturnValue({ data: undefined, isPending: false, isError: true, refetch });
    render(<EmployeeAccessLogWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thử lại" }));
    expect(refetch).toHaveBeenCalled();
  });

  test("renders a dedicated unified employee access log with identity and warning context", () => {
    hooks.useEmployeeSecurityFeed.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        page: 1,
        limit: 50,
        total: 1,
        totalPages: 1,
        items: [{
          id: "event-1",
          sourceType: "SECURITY_EVENT",
          eventType: "RAPID_SESSION_REPLACEMENT",
          tenantId: "tenant-1",
          userId: "teacher-1",
          userName: "Nguyễn Văn Giáo Viên",
          userEmail: "teacher@erg.edu.vn",
          severity: "HIGH",
          platform: "WEB_DESKTOP",
          result: "WARNING",
          riskCode: "RAPID_SESSION_REPLACEMENT",
          ipAddress: "10.0.0.12",
          metadata: {},
          occurredAt: "2026-07-15T08:05:00Z",
        }],
      },
    });

    hooks.useEmployees.mockReturnValue(emptyPeople);
    render(<EmployeeAccessLogWorkspace tenantId="tenant-1" />);

    expect(screen.getByText("Nguyễn Văn Giáo Viên")).toBeInTheDocument();
    expect(screen.getByText("Đổi phiên đăng nhập liên tục trong thời gian ngắn")).toBeInTheDocument();
    expect(screen.queryByText("RAPID_SESSION_REPLACEMENT")).not.toBeInTheDocument();
    expect(screen.getByText("Máy tính")).toBeInTheDocument();
    expect(screen.getByText("10.0.0.12")).toBeInTheDocument();
    expect(screen.getByText("Cảnh báo")).toBeInTheDocument();
  });

  test("edits basic and professional employee information from the detail drawer", async () => {
    const update = vi.fn().mockResolvedValue({});
    hooks.useEmployeeCommands.mockReturnValue({
      create: { mutateAsync: vi.fn(), isPending: false }, update: { mutateAsync: update, isPending: false },
      status: { mutateAsync: vi.fn(), isPending: false }, roles: { mutateAsync: vi.fn(), isPending: false },
      resetCredential: { mutateAsync: vi.fn(), isPending: false }, revokeSession: { mutateAsync: vi.fn(), isPending: false }, purge: { mutateAsync: vi.fn(), isPending: false },
    });
    hooks.useEmployeeDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", phone: "0909", status: "ACTIVE", roles: ["lms_teacher"] }, sessions: [] },
        profile: { id: "profile-1", userId: "user-1", tenantId: "tenant-1", employeeCode: "GV-001", jobTitle: "Teacher", emergencyContact: {} },
      },
    });

    render(<EmployeeDetailDrawer tenantId="tenant-1" userId="user-1" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa hồ sơ" }));
    fireEvent.change(screen.getByLabelText("Họ và tên"), { target: { value: "Teacher Updated" } });
    fireEvent.change(screen.getByLabelText("Chức danh"), { target: { value: "Senior Teacher" } });
    fireEvent.click(screen.getByRole("button", { name: "Lưu hồ sơ" }));

    await waitFor(() => expect(update).toHaveBeenCalledWith({
      userId: "user-1",
      payload: expect.objectContaining({
        fullName: "Teacher Updated",
        profile: expect.objectContaining({ employeeCode: "GV-001", jobTitle: "Senior Teacher" }),
      }),
    }));
  });

  const openEdit = (roles: string[], profile: object | null) => {
    const update = vi.fn().mockResolvedValue({});
    const c = () => ({ mutateAsync: vi.fn(), isPending: false });
    hooks.useEmployeeCommands.mockReturnValue({ create: c(), update: { mutateAsync: update, isPending: false }, status: c(), roles: c(), resetCredential: c(), revokeSession: c(), purge: c(), unlockLogin: c() });
    hooks.useEmployeeDetail.mockReturnValue({ isPending: false, isError: false, data: { account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", status: "ACTIVE", roles }, sessions: [] }, profile } });
    render(<EmployeeDetailDrawer tenantId="tenant-1" userId="user-1" onClose={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Chỉnh sửa hồ sơ" }));
    return update;
  };
  const stored = { employeeCode: "GV-001", joinedAt: "2024-09-01", terminatedAt: "2026-05-31", emergencyContact: { name: "Người Thân", phone: "0900" } };

  test("marking a teacher as visiting keeps the dates and the emergency contact", async () => {
    const update = openEdit(["lms.instructor"], stored);
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Loại giáo viên" }));
    fireEvent.click(screen.getByRole("option", { name: "Thỉnh giảng" }));
    fireEvent.click(screen.getByRole("button", { name: "Lưu hồ sơ" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0]![0].payload.profile).toMatchObject({ teacherType: "VISITING", joinedAt: "2024-09-01", terminatedAt: "2026-05-31", emergencyContact: { name: "Người Thân", phone: "0900" } });
    expect(screen.queryByText(/Chưa có hồ sơ/)).not.toBeInTheDocument();
  });

  test("the teacher type is neither shown nor sent for someone who is not a teacher", async () => {
    const update = openEdit(["pdt_operator"], stored);
    expect(screen.queryByRole("combobox", { name: "Loại giáo viên" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Lưu hồ sơ" }));
    await waitFor(() => expect(update).toHaveBeenCalled());
    expect(update.mock.calls[0]![0].payload.profile.teacherType).toBeUndefined();
  });

  test("without a profile the code field says why it is needed", () => {
    openEdit(["lms.instructor"], null);
    expect(screen.getByLabelText("Mã nhân viên")).toHaveAccessibleDescription("Chưa có hồ sơ: nhập mã nhân viên thì mới lưu được.");
    expect(screen.getByRole("button", { name: "Lưu hồ sơ" })).toBeDisabled();
  });

  const commandsWith = (over: Record<string, unknown>) => {
    const c = () => ({ mutateAsync: vi.fn(), isPending: false });
    hooks.useEmployeeCommands.mockReturnValue({ create: c(), update: c(), status: c(), roles: c(), resetCredential: c(), revokeSession: c(), purge: c(), unlockLogin: c(), ...over });
  };

  test("the lock action is offered only for an account whose roles the person could hand out", () => {
    commandsWith({});
    hooks.useEmployees.mockReturnValue({
      isPending: false, isError: false,
      data: { users: [{ id: "user-1", email: "teacher@erg.edu.vn", fullName: "Teacher One", status: "ACTIVE", roles: ["super_admin"], isProfileCompleted: true, createdAt: "2026-01-01T00:00:00Z" }], meta: { page: 1, limit: 25, total: 1, totalPages: 1 } },
    });
    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thao tác cho Teacher One" }));
    expect(screen.getByText("Xem hồ sơ")).toBeInTheDocument();
    expect(screen.queryByText("Khoá tài khoản")).toBeNull();
  });

  test("row status toggle only fires after confirming", async () => {
    hooks.useAssignableRoles.mockReturnValue({ data: [{ id: "role_lms_teacher", label: "Giáo viên", code: "lms_teacher" }], isPending: false, isError: false });
    const status = vi.fn().mockResolvedValue({});
    commandsWith({ status: { mutate: status, mutateAsync: vi.fn(), isPending: false } });
    hooks.useEmployees.mockReturnValue({
      isPending: false, isError: false,
      data: { users: [{ id: "user-1", email: "teacher@erg.edu.vn", fullName: "Teacher One", status: "ACTIVE", roles: ["lms_teacher"], isProfileCompleted: true, createdAt: "2026-01-01T00:00:00Z" }], meta: { page: 1, limit: 25, total: 1, totalPages: 1 } },
    });
    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thao tác cho Teacher One" }));
    fireEvent.click(screen.getByText("Khoá tài khoản"));
    expect(status).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Khoá" }));
    await waitFor(() => expect(status).toHaveBeenCalledWith({ userId: "user-1", status: "INACTIVE" }));
  });

  const oneTeacher = () => hooks.useEmployees.mockReturnValue({
    isPending: false, isError: false,
    data: { users: [{ id: "user-1", email: "teacher@erg.edu.vn", fullName: "Teacher One", status: "ACTIVE", roles: ["lms_teacher"], isProfileCompleted: true, createdAt: "2026-01-01T00:00:00Z" }], meta: { page: 1, limit: 25, total: 1, totalPages: 1 } },
  });

  test("permanent delete is hidden from anyone but the platform admin", () => {
    access.platformAdmin = false;
    oneTeacher();
    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thao tác cho Teacher One" }));
    expect(screen.getByText("Gán nhóm quyền")).toBeInTheDocument();
    expect(screen.queryByText("Xoá vĩnh viễn tài khoản")).not.toBeInTheDocument();
  });

  test("the open profile is kept in the URL and permanent delete sits behind the profile menu", () => {
    access.platformAdmin = true;
    oneTeacher();
    hooks.useEmployeeDetail.mockReturnValue({
      isPending: false, isError: false,
      data: {
        account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", phone: "0909", status: "INACTIVE", roles: ["lms_teacher"] }, sessions: [] },
        profile: { id: "profile-1", userId: "user-1", tenantId: "tenant-1", employeeCode: "GV-001", emergencyContact: {} },
      },
    });
    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByText("Teacher One"));
    expect(new URLSearchParams(window.location.search).get("employeeId")).toBe("user-1");
    expect(screen.getByRole("button", { name: "Mở khoá tài khoản" })).toBeInTheDocument();
    expect(screen.queryByText("Xoá vĩnh viễn tài khoản")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Thao tác khác" }));
    expect(screen.getByText("Xoá vĩnh viễn tài khoản")).toBeInTheDocument();
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Đóng hồ sơ nhân sự" }));
    expect(window.location.search).toBe("");
    access.platformAdmin = false;
  });

  test("permanent delete unlocks only after typing the person's e-mail or name", async () => {
    access.platformAdmin = true;
    const purge = vi.fn().mockResolvedValue({});
    commandsWith({ purge: { mutateAsync: purge, isPending: false } });
    oneTeacher();
    render(<EmployeeListWorkspace tenantId="tenant-1" />);
    fireEvent.click(screen.getByRole("button", { name: "Thao tác cho Teacher One" }));
    fireEvent.click(screen.getByText("Xoá vĩnh viễn tài khoản"));

    expect(screen.getByText(/không thể hoàn tác/)).toBeInTheDocument();
    expect(screen.getByText(/lịch sử điểm danh, bài đã giao, nhật ký/)).toBeInTheDocument();
    const confirm = screen.getByRole("button", { name: "Xoá vĩnh viễn" });
    expect(confirm).toBeDisabled();
    const input = screen.getByLabelText("Nhập e-mail hoặc họ tên để xác nhận");
    fireEvent.change(input, { target: { value: "someone else" } });
    expect(confirm).toBeDisabled();
    fireEvent.change(input, { target: { value: " TEACHER@erg.edu.vn " } });
    expect(confirm).toBeEnabled();
    fireEvent.click(confirm);
    await waitFor(() => expect(purge).toHaveBeenCalledWith({ userId: "user-1" }));
    access.platformAdmin = false;
  });

  test("detail drawer reset credential and session revoke need confirmation", async () => {
    const reset = vi.fn().mockResolvedValue({});
    const revoke = vi.fn().mockResolvedValue({});
    commandsWith({ resetCredential: { mutateAsync: reset, isPending: false }, revokeSession: { mutateAsync: revoke, isPending: false } });
    hooks.useEmployeeDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", phone: "0909", status: "ACTIVE", roles: ["lms_teacher"] }, sessions: [] },
        profile: { id: "profile-1", userId: "user-1", tenantId: "tenant-1", employeeCode: "GV-001", jobTitle: "Teacher", emergencyContact: {} },
      },
    });
    render(<EmployeeDetailDrawer tenantId="tenant-1" userId="user-1" onClose={vi.fn()} />);
    expect(screen.getByText("Đang hoạt động")).toBeInTheDocument();
    expect(screen.queryByText("ACTIVE")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Đặt lại mật khẩu" }));
    expect(screen.getByRole("heading", { name: "Đặt lại mật khẩu" })).toBeInTheDocument();
    expect(reset).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Xác nhận" }));
    await waitFor(() => expect(reset).toHaveBeenCalledWith({ delivery: "ONE_TIME_PASSWORD", userId: "user-1" }));
    expect(revoke).not.toHaveBeenCalled();
  });

  // Built from local parts so the expected HH:mm holds in any test time zone.
  const lockedUntil = new Date(2026, 11, 23, 14, 5).toISOString();
  const lockWarning = "Đang bị khoá đến 14:05 do nhập sai mật khẩu nhiều lần.";
  const unlockName = { name: "Mở khoá đăng nhập" };
  const openDrawer = (lock: { loginLockedUntil?: string | null }) => {
    hooks.useEmployeeDetail.mockReturnValue({
      isPending: false,
      isError: false,
      data: {
        account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", status: "ACTIVE", roles: ["lms_teacher"] }, sessions: [] },
        ...lock,
      },
    });
    render(<EmployeeDetailDrawer tenantId="tenant-1" userId="user-1" onClose={vi.fn()} />);
  };

  test("detail drawer shows the temporary login lock and its unlock button", () => {
    commandsWith({});
    openDrawer({ loginLockedUntil: lockedUntil });
    expect(screen.getByText(lockWarning)).toBeInTheDocument();
    expect(screen.getByRole("button", unlockName)).toBeEnabled();
  });

  test.each([{ loginLockedUntil: null }, {}])("detail drawer shows no login lock for %o", (lock) => {
    commandsWith({});
    openDrawer(lock);
    expect(screen.queryByText(/do nhập sai mật khẩu/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", unlockName)).not.toBeInTheDocument();
  });

  const unlockedDetail = (status: string) => ({
    account: { user: { id: "user-1", fullName: "Teacher One", email: "teacher@erg.edu.vn", status, roles: ["lms_teacher"] }, sessions: [] },
    loginLockedUntil: null,
  });

  test("detail drawer unlocks the login and confirms it", async () => {
    toast.success.mockClear();
    const unlock = vi.fn().mockResolvedValue(unlockedDetail("ACTIVE"));
    commandsWith({ unlockLogin: { mutateAsync: unlock, isPending: false } });
    openDrawer({ loginLockedUntil: lockedUntil });
    fireEvent.click(screen.getByRole("button", unlockName));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã mở khoá đăng nhập. Nhân sự đăng nhập lại được ngay bằng mật khẩu hiện tại."));
    expect(unlock).toHaveBeenCalledWith({ userId: "user-1" });
  });

  test("detail drawer warns that a disabled account still cannot sign in", async () => {
    toast.success.mockClear();
    toast.warning.mockClear();
    // The drawer still shows ACTIVE: the status in the unlock response is the fresher one.
    commandsWith({ unlockLogin: { mutateAsync: vi.fn().mockResolvedValue(unlockedDetail("INACTIVE")), isPending: false } });
    openDrawer({ loginLockedUntil: lockedUntil });
    fireEvent.click(screen.getByRole("button", unlockName));
    await waitFor(() => expect(toast.warning).toHaveBeenCalledWith("Đã gỡ khoá do nhập sai mật khẩu, nhưng nhân sự vẫn chưa đăng nhập được vì tài khoản đang ở trạng thái «Đã khoá»."));
    expect(toast.success).not.toHaveBeenCalled();
  });

  test("detail drawer promises nothing when it cannot tell whether sign-in will work", async () => {
    toast.success.mockClear();
    toast.warning.mockClear();
    commandsWith({ unlockLogin: { mutateAsync: vi.fn().mockResolvedValue(unlockedDetail("INVITED")), isPending: false } });
    openDrawer({ loginLockedUntil: lockedUntil });
    fireEvent.click(screen.getByRole("button", unlockName));
    await waitFor(() => expect(toast.success).toHaveBeenCalledWith("Đã gỡ khoá do nhập sai mật khẩu."));
    expect(toast.warning).not.toHaveBeenCalled();
  });

  test("detail drawer keeps the lock visible when unlocking fails", async () => {
    toast.success.mockClear();
    const unlock = vi.fn().mockRejectedValue(new Error("boom"));
    commandsWith({ unlockLogin: { mutateAsync: unlock, isPending: false } });
    openDrawer({ loginLockedUntil: lockedUntil });
    fireEvent.click(screen.getByRole("button", unlockName));
    await waitFor(() => expect(unlock).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve));
    expect(toast.success).not.toHaveBeenCalled();
    expect(screen.getByText(lockWarning)).toBeInTheDocument();
    expect(screen.getByRole("button", unlockName)).toBeInTheDocument();
  });

  test("detail drawer disables the unlock button while unlocking", () => {
    commandsWith({ unlockLogin: { mutateAsync: vi.fn(), isPending: true } });
    openDrawer({ loginLockedUntil: lockedUntil });
    expect(screen.getByRole("button", { name: /Mở khoá đăng nhập/ })).toBeDisabled();
  });
});
