import { act, render } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import { AUTH_SESSION_INVALID_EVENT } from "@/lib/api-client";
import { AUTH_ACCOUNT_CHANGED_EVENT } from "@/platform/auth/api/auth-storage";
import { persistStudentSession, STUDENT_TEMP_SESSION_KEY } from "@/platform/auth/api/auth-token-storage";
import { RootLayout } from "./root-layout";

vi.mock("@tanstack/react-router", () => ({ Outlet: () => null, useLocation: () => ({ pathname: "/" }), useNavigate: () => () => undefined }));
vi.mock("@/themes/ErgMuiProvider", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/erg-mui/erg-toaster", () => ({ ErgToaster: () => null }));
vi.mock("@/components/seo/app-seo", () => ({ AppSeo: () => null }));
vi.mock("@/features/notifications/push/push-floating-host", () => ({ PushFloatingHost: () => null }));
vi.mock("@/features/notifications/push/push-permission-prompt", () => ({ PushPermissionPrompt: () => null }));

it("has forgotten the student by the time the sign-out is announced", () => {
  render(<RootLayout />);
  persistStudentSession({ id: "hs-1", accessToken: "token", portal: "elearning" });
  const seen: (string | null)[] = [];
  const look = () => seen.push(sessionStorage.getItem(STUDENT_TEMP_SESSION_KEY));
  window.addEventListener(AUTH_ACCOUNT_CHANGED_EVENT, look);
  act(() => void window.dispatchEvent(new Event(AUTH_SESSION_INVALID_EVENT)));
  window.removeEventListener(AUTH_ACCOUNT_CHANGED_EVENT, look);
  expect(seen).toEqual([null]);
});
