import { render } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AmsPunchReminder } from "@/features/ams/components/ams-punch-reminder";
import { LmsTeacherShell } from "@/features/lms/components/lms-teacher-shell";

const h = vi.hoisted(() => ({ navigate: vi.fn(), onOpen: undefined as undefined | ((hash: string) => void) }));
vi.mock("./punch-reminder-dialog", () => ({ PunchReminderDialog: ({ onOpen }: { onOpen: (hash: string) => void }) => { h.onOpen = onOpen; return null; } }));
vi.mock("@tanstack/react-router", () => ({ Outlet: () => null, useLocation: () => ({ pathname: "/ams" }), useNavigate: () => h.navigate }));
vi.mock("@/components/portal/ErgPortalLayout", () => ({ default: () => null }));
vi.mock("@/features/lms/components/teacher-offline-sync", () => ({ TeacherOfflineSync: () => null }));
vi.mock("@/features/lms/components/use-lms-teacher-shell-controller", () => ({
  useLmsTeacherShellController: () => ({ isMobile: false, pathname: "/teacher", classes: [], selectedClassOptions: [], filteredMenuGroups: [], schools: [], grantedPermissions: [], deniedPermissions: [], navigate: h.navigate }),
}));

beforeEach(() => vi.clearAllMocks());

describe("the reminder's hash reaches the punch screen", () => {
  it.each([
    ["AMS", <AmsPunchReminder key="ams" menuGroups={[]} />, "/ams/timekeeping#tai-truong-s2"],
    ["teacher", <LmsTeacherShell key="lms" />, "/teacher/timekeeping#tai-truong-s2"],
  ])("in the %s portal", (_, portal, href) => {
    render(portal);
    h.onOpen?.("#tai-truong-s2");
    expect(h.navigate).toHaveBeenCalledWith({ href });
  });
});
