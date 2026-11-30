import { renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ permissions: [] as string[] }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({
  useAuthSession: () => ({ session: { permissions: session.permissions } }),
}));

import { useAmsAccess } from "./use-ams-access";

describe("useAmsAccess", () => {
  beforeEach(() => {
    session.permissions = [];
  });

  it("read only is it_staff without cost", () => {
    session.permissions = ["ams.read"];
    expect(renderHook(() => useAmsAccess()).result.current).toEqual({ role: "it_staff", canSeeCost: false, canManage: false, canDelete: false, canAdmin: false });
  });

  it("manage + delete + finance is manager with cost", () => {
    session.permissions = ["ams.read", "ams.manage", "ams.delete", "ams.finance"];
    expect(renderHook(() => useAmsAccess()).result.current).toMatchObject({ role: "manager", canSeeCost: true, canManage: true, canDelete: true, canAdmin: false });
  });

  it("manage without delete is it_staff who cannot delete", () => {
    session.permissions = ["ams.read", "ams.manage"];
    expect(renderHook(() => useAmsAccess()).result.current).toMatchObject({ role: "it_staff", canManage: true, canDelete: false });
  });

  it("wildcard is admin with everything", () => {
    session.permissions = ["*"];
    expect(renderHook(() => useAmsAccess()).result.current).toEqual({ role: "admin", canSeeCost: true, canManage: true, canDelete: true, canAdmin: true });
  });
});
