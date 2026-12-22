import type { FormEvent, ReactNode } from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useNoelHandover } from "@/components/seasonal/noel-handover-store";
import { PortalLoginPage } from "@/platform/auth/components/portal-login-page";

const loginStudent = vi.hoisted(() => vi.fn());

vi.mock("@/domain/seasonal/noel-season", async (original) => ({ ...(await original<object>()), activeNoelPhase: () => "countdown" }));
vi.mock("@tanstack/react-router", () => ({ useLocation: () => ({ searchStr: "" }), useNavigate: () => vi.fn() }));
vi.mock("@/platform/auth/api/student-auth-storage", () => ({ getCurrentStudentSession: () => null, loginStudent }));
vi.mock("@/platform/auth/hooks/use-auth-session", () => ({ useAuthSession: () => ({ account: null, session: null, loginForm: { email: "a", password: "b" }, notice: null }) }));
vi.mock("@/platform/auth/components/portal-login-presentation", () => ({ NoticeBanner: () => null, PortalLoginShell: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/platform/auth/components/auth-form-panel", () => ({
  AuthFormPanel: ({ onLoginSubmit }: { onLoginSubmit: (event: FormEvent<HTMLFormElement>) => void }) => <form aria-label="login" onSubmit={onLoginSubmit} />,
}));

function Probe() {
  return <output>{useNoelHandover() ? "sweeping" : "still"}</output>;
}

async function submit() {
  render(<><Probe /><PortalLoginPage portal="elearning" /></>);
  await act(async () => void fireEvent.submit(screen.getByRole("form", { name: "login" })));
}

describe("Christmas hand-over after sign-in", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    act(() => vi.runAllTimers());
    vi.useRealTimers();
  });

  it("never starts when the sign-in fails", async () => {
    loginStudent.mockRejectedValue(new Error("sai"));
    await submit();
    expect(screen.getByRole("status").textContent).toBe("still");
  });

  it("starts after a successful sign-in and is gone within 1.2s", async () => {
    loginStudent.mockResolvedValue({ name: "An" });
    await submit();
    expect(screen.getByRole("status").textContent).toBe("sweeping");
    act(() => vi.advanceTimersByTime(1200));
    expect(screen.getByRole("status").textContent).toBe("still");
  });
});
