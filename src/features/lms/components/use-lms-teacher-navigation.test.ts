import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useLmsTeacherNavigation } from "@/features/lms/components/use-lms-teacher-navigation";

const preview = vi.hoisted(() => ({ on: true }));
vi.mock("@/platform/auth/hooks/use-student-preview", () => ({ useIsStudentPreview: () => preview.on }));

function navigation({ permissions = ["*"], denied = [] as string[], previewClassId = "c1" } = {}) {
  const { result } = renderHook(() => useLmsTeacherNavigation({
    bootstrapPermissions: { grantedPermissions: permissions, deniedPermissions: denied },
    previewClassId,
    session: null,
    unreadNotificationCount: 0,
  }));
  const menu = result.current.filteredMenuGroups.flatMap((group) => group.items);
  const daily = result.current.mobileMoreItems.filter((item) => item.group === "Hằng ngày");
  return { menu, daily, entry: menu.find((item) => item.id === "student-preview"), tile: daily.find((item) => item.label === "Xem như học sinh") };
}

describe("«Xem như học sinh» in the teacher navigation", () => {
  beforeEach(() => { preview.on = true; });

  it("sits right after Hộp thư and at the end of Hằng ngày", () => {
    const { menu, daily } = navigation();
    expect(menu[menu.findIndex((item) => item.id === "notifications-inbox") + 1]?.id).toBe("student-preview");
    expect(daily.at(-1)?.label).toBe("Xem như học sinh");
  });

  it("opens the picked class, or the picker without one", () => {
    expect(navigation().entry?.path).toBe("/student?previewClass=c1");
    expect(navigation().tile?.path).toBe("/student?previewClass=c1");
    expect(navigation({ previewClassId: "" }).entry?.path).toBe("/student");
    expect(navigation({ previewClassId: "" }).tile?.path).toBe("/student");
  });

  it.each([
    ["no permission", { permissions: ["lms.notification.read"] }],
    ["permission denied", { denied: ["elearning.student.preview"] }],
  ])("is hidden with %s", (_case, options) => {
    const { entry, tile } = navigation(options);
    expect(entry).toBeUndefined();
    expect(tile).toBeUndefined();
  });

  it("is hidden when the session is not a preview session", () => {
    preview.on = false;
    const { entry, tile } = navigation();
    expect(entry).toBeUndefined();
    expect(tile).toBeUndefined();
  });
});
