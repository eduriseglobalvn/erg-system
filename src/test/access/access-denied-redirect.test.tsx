import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { MyAccess } from "@/platform/auth/access/my-access-types";
import { twoScreenTeacherAccess, viewOnlySchoolAccess } from "@/test/fixtures/my-access-fixtures";

const adminSession = { workspaces: ["ADMIN"], permissions: ["lms.admin"], deniedPermissions: [], portals: ["lcms"], roles: [] };
const { access, navigate, search, session } = vi.hoisted(() => ({ access: { value: null as MyAccess | null }, navigate: vi.fn(), search: { value: "" }, session: { value: {} as Record<string, unknown> } }));

vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
  useLocation: () => ({ searchStr: search.value }),
  useNavigate: () => navigate,
}));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({
    account: { email: "admin@erg.edu.vn" },
    session: session.value,
  }),
}));
vi.mock("@/platform/auth/access/my-access", () => ({ useMyAccessAnswer: () => access.value }));
vi.mock("@/platform/auth/api/auth-api", () => ({ authApi: { logout: vi.fn() } }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ logoutAccount: vi.fn() }));
vi.mock("@/platform/auth/api/auth-token-storage", () => ({ readStoredAuthSession: vi.fn(() => null) }));
vi.mock("@/platform/auth/api/student-auth-storage", () => ({ getCurrentStudentSession: vi.fn(() => null), logoutStudentSession: vi.fn() }));

import { AccessDeniedPage } from "@/platform/auth/components/access-denied-page";

describe("AccessDeniedPage auto-redirect", () => {
  beforeEach(() => {
    navigate.mockClear();
    session.value = adminSession;
    access.value = null;
  });

  it("returns the user to a route they are allowed to open", () => {
    search.value = "?portal=lcms&redirect=%2Fadmin%2Fprofile";
    render(<AccessDeniedPage />);
    expect(navigate).toHaveBeenCalledWith({ href: "/admin/profile", replace: true });
  });

  it("does not bounce back to a route the guard has no rule for (redirect loop)", () => {
    search.value = "?portal=lcms&redirect=%2Fadmin%2Fno-such-route";
    render(<AccessDeniedPage />);
    expect(navigate).not.toHaveBeenCalled();
  });

  it("sends a learner-only session to the student home instead of showing the denial", () => {
    session.value = { workspaces: ["STUDENT"], permissions: ["elearning.assignment.read_self"], deniedPermissions: [], portals: ["elearning"], roles: [] };
    search.value = "?portal=lms&email=&redirect=%2Fadmin%2Fnotifications";
    render(<AccessDeniedPage />);
    expect(navigate).toHaveBeenCalledWith({ href: "/student", replace: true });
  });

  it("names the Admin Workspace for a /admin page and keeps the denial for a teacher", () => {
    session.value = { workspaces: ["TEACHER"], permissions: ["lms.dashboard.read"], deniedPermissions: [], portals: ["lms"], roles: [] };
    search.value = "?portal=lms&email=&redirect=%2Fadmin";
    const { container } = render(<AccessDeniedPage />);
    expect(container.querySelector("h1")?.textContent).toBe("Bạn chưa có quyền vào Cổng quản trị");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("goes back to a page only the server's answer opens", () => {
    session.value = { workspaces: ["ADMIN"], permissions: viewOnlySchoolAccess.permissions, deniedPermissions: [], portals: ["lcms"], roles: [] };
    access.value = viewOnlySchoolAccess;
    search.value = "?portal=ADMIN&redirect=%2Fadmin";
    render(<AccessDeniedPage />);
    expect(navigate).toHaveBeenCalledWith({ href: "/admin", replace: true });
  });

  it("offers the first allowed screen when the refused page is in the account's only workspace", () => {
    session.value = { workspaces: ["TEACHER"], permissions: twoScreenTeacherAccess.permissions, deniedPermissions: [], portals: ["lms"], roles: [] };
    access.value = twoScreenTeacherAccess;
    search.value = "?portal=TEACHER&redirect=%2Fteacher%2Fhome";
    const { container } = render(<AccessDeniedPage />);
    expect(navigate).not.toHaveBeenCalled();
    expect(container.querySelector('a[href="/teacher/attendance"]')).toBeTruthy();
  });
});
