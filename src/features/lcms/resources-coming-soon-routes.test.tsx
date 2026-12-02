import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const router = vi.hoisted(() => ({ navigate: vi.fn(), pathname: "/admin/content/resources" }));

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => router.navigate,
  useRouterState: ({ select }: { select: (state: { location: { pathname: string } }) => string }) => select({ location: { pathname: router.pathname } }),
}));
vi.mock("@/features/lcms/admin-shell-context", () => ({
  useAdminShellModel: () => ({ activeLeaf: { id: "admin-learning-resources" }, isPreservedWorkspace: true }),
}));
vi.mock("@/layouts/dashboard/components/dashboard-content", () => ({
  DashboardContent: () => <div>resource explorer</div>,
}));
vi.mock("@/features/lms/components/lms-teacher-shell-context", () => ({
  useLmsTeacherShellModel: () => ({ learningResourceScope: {} }),
}));
vi.mock("@/features/lms/components/lms-teacher-shell-pages", () => ({
  LearningResourceLibraryPage: () => <div>resource explorer</div>,
}));

import { AdminContentWorkspaceRoute } from "@/features/lcms/admin-route-pages";
import { TeacherResourcesRoute } from "@/features/lms/components/lms-teacher-route-pages";

describe("Tài nguyên is closed until it is finished", () => {
  beforeEach(() => router.navigate.mockClear());

  it("shows the placeholder on the admin resources route and never mounts the explorer", () => {
    render(<AdminContentWorkspaceRoute />);
    expect(screen.getByText("Tài nguyên đang được hoàn thiện")).toBeInTheDocument();
    expect(screen.queryByText("resource explorer")).not.toBeInTheDocument();
    screen.getByRole("button", { name: "Về trang chủ" }).click();
    expect(router.navigate).toHaveBeenCalledWith({ href: "/admin" });
  });

  it("leaves the other admin content screens alone", () => {
    router.pathname = "/admin/content/quiz-bank";
    render(<AdminContentWorkspaceRoute />);
    expect(screen.getByText("resource explorer")).toBeInTheDocument();
    router.pathname = "/admin/content/resources";
  });

  it("shows the placeholder on the teacher resources route with a way back to the teacher home", () => {
    render(<TeacherResourcesRoute />);
    expect(screen.getByText("Tài nguyên đang được hoàn thiện")).toBeInTheDocument();
    expect(screen.queryByText("resource explorer")).not.toBeInTheDocument();
    screen.getByRole("button", { name: "Về trang chủ" }).click();
    expect(router.navigate).toHaveBeenCalledWith({ href: "/teacher/home" });
  });
});
