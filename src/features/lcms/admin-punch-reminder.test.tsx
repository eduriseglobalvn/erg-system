import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import AdminPage from "@/app/pages/admin/admin-page";
import AdminPunchReminder from "@/features/lcms/admin-punch-reminder";
import { LmsTeacherShell } from "@/features/lms/components/lms-teacher-shell";

const h = vi.hoisted(() => ({
  navigate: vi.fn(),
  askToday: vi.fn(),
  pathname: "/admin",
  permissions: ["*"] as string[],
  denied: [] as string[],
  today: { date: "2026-12-31", reminder: "IN" } as Record<string, unknown>,
}));
vi.mock("@tanstack/react-router", () => ({ Outlet: () => null, useLocation: () => ({ pathname: h.pathname }), useNavigate: () => h.navigate }));
vi.mock("@/features/timekeeping/api/timekeeping-query", () => ({ useTimekeepingToday: (enabled: boolean) => {
  h.askToday(enabled);
  return { data: enabled ? h.today : undefined, isError: false };
} }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ session: { permissions: h.permissions, deniedPermissions: h.denied } }) }));
vi.mock("@/features/lcms", () => ({ AdminErgPortalShell: () => null, AdminPortalShell: () => null }));
vi.mock("@/features/elearning/chat/components/support-popup", () => ({ SupportPopup: () => null }));
vi.mock("@/components/portal/ErgPortalLayout", () => ({ default: () => null }));
vi.mock("@/features/lms/components/teacher-offline-sync", () => ({ TeacherOfflineSync: () => null }));
vi.mock("@/features/lms/components/use-lms-teacher-shell-controller", () => ({
  useLmsTeacherShellController: () => ({ isMobile: false, pathname: "/teacher", classes: [], selectedClassOptions: [], filteredMenuGroups: [], schools: [], grantedPermissions: ["*"], deniedPermissions: [], navigate: h.navigate }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  h.permissions = ["*"];
  h.denied = [];
});

describe("the punch reminder in the admin portal", () => {
  it.each([["IN", "Bạn chưa chấm vào"], ["OUT", "Bạn chưa chấm ra"]])("asks an admin who has not punched %s, and «Chấm ngay» opens the punch screen", async (reminder, title) => {
    h.today = { date: "2026-12-31", reminder };
    render(<AdminPage />);
    expect(await screen.findByText(title)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Chấm ngay" }));
    expect(h.navigate).toHaveBeenCalledWith({ href: "/teacher/timekeeping" });
  });

  it("goes to the school's own card", async () => {
    h.today = { date: "2026-12-31", schoolPunches: [{ schoolId: "s2", reminder: "IN" }] };
    render(<AdminPage />);
    fireEvent.click(await screen.findByRole("button", { name: "Chấm ngay" }));
    expect(h.navigate).toHaveBeenCalledWith({ href: "/teacher/timekeeping#tai-truong-s2" });
  });

  it("asks nothing for an account that cannot punch", () => {
    h.today = { date: "2027-01-02", reminder: "IN" };
    h.permissions = ["lms.admin"];
    render(<AdminPunchReminder />);
    expect(h.askToday).toHaveBeenCalled();
    expect(h.askToday).not.toHaveBeenCalledWith(true);
    expect(screen.queryByRole("button", { name: "Chấm ngay" })).toBeNull();
  });

  it("asks nothing for an account that is denied punching", () => {
    h.today = { date: "2027-01-04", reminder: "IN" };
    h.denied = ["timekeeping.self"];
    render(<AdminPunchReminder />);
    expect(h.askToday).not.toHaveBeenCalledWith(true);
    expect(screen.queryByRole("button", { name: "Chấm ngay" })).toBeNull();
  });

  it("«Để sau» in the teacher portal holds in the admin portal", async () => {
    h.today = { date: "2027-01-03", reminder: "IN" };
    const teacher = render(<LmsTeacherShell />);
    fireEvent.click(await screen.findByRole("button", { name: "Để sau" }));
    teacher.unmount();
    render(<AdminPunchReminder />);
    expect(h.askToday).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole("button", { name: "Chấm ngay" })).toBeNull();
  });
});
