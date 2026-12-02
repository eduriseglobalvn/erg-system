import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { TimekeepingPathProvider } from "@/features/timekeeping/components/timekeeping-paths";

const navigate = vi.hoisted(() => vi.fn());
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }));

import { useRequestsNav } from "./use-requests-nav";

describe("useRequestsNav", () => {
  it("stays in the teacher workspace by default", () => {
    renderHook(() => useRequestsNav()).result.current.toForm("explanation", "2026-10-14");
    expect(navigate).toHaveBeenLastCalledWith({ href: "/teacher/timekeeping/requests?new=explanation&date=2026-10-14", replace: false });
  });

  it("follows the workspace that mounts the screens", () => {
    const wrapper = ({ children }: { children: ReactNode }) => <TimekeepingPathProvider value={(p) => `/ams${p}`}>{children}</TimekeepingPathProvider>;
    renderHook(() => useRequestsNav(), { wrapper }).result.current.toList();
    expect(navigate).toHaveBeenLastCalledWith({ href: "/ams/timekeeping/requests", replace: false });
  });
});
