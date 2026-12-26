import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { setSeasonPreview } from "@/domain/seasonal/season-preview";
import { loadMyTheme, saveMyTheme } from "@/features/elearning/student-dashboard/api/student-theme-api";
import { readGoal, writeGoal } from "@/features/elearning/student-dashboard/utils/new-year-goal";

import { useAccountStudentTheme } from "./use-account-student-theme";

vi.mock("@/features/elearning/student-dashboard/api/student-theme-api", async (original) => ({
  ...(await original<object>()),
  loadMyTheme: vi.fn(),
  saveMyTheme: vi.fn(async (theme: string) => theme),
}));

let answer: (theme: string) => void;
beforeEach(() => {
  vi.mocked(loadMyTheme).mockImplementation(() => new Promise<string>((resolve) => (answer = resolve)) as ReturnType<typeof loadMyTheme>);
  vi.mocked(saveMyTheme).mockClear();
});
afterEach(() => {
  setSeasonPreview(null, (url) => url);
  localStorage.clear();
});

function mount(accountId: string) {
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  return renderHook(() => useAccountStudentTheme(accountId), { wrapper });
}

it("keeps a pick made in a preview on screen only, whatever the server answers later", async () => {
  setSeasonPreview({ event: "tet", phase: "day", date: 1, time: null, setTime: () => {} }, (url) => url);
  const page = mount("preview");
  act(() => page.result.current.onChange("warm"));
  await act(async () => answer("light"));
  expect(page.result.current).toMatchObject({ choice: "warm", noelLook: "auto" });
  expect(writeGoal("preview", 2027, 1)).toBe(1);
  expect(readGoal("preview", 2027)).toBe(1);
  expect(saveMyTheme).not.toHaveBeenCalled();
  expect(localStorage.length).toBe(0);
});

it("starts a preview on the seasonal look, not the account's scheme", async () => {
  localStorage.setItem("erg.student-theme.stored", "warm");
  setSeasonPreview({ event: "tet", phase: "day", date: 1, time: null, setTime: () => {} }, (url) => url);
  const page = mount("stored");
  await act(async () => answer("warm"));
  expect(page.result.current.choice).toBe("light");
});

it("saves to the account and the device without a preview", async () => {
  const page = mount("real");
  act(() => page.result.current.onChange("warm"));
  writeGoal("real", 2027, 1);
  await waitFor(() => expect(saveMyTheme).toHaveBeenCalled());
  expect(localStorage.length).toBe(2);
  await act(async () => answer("light"));
  await waitFor(() => expect(page.result.current.choice).toBe("light"));
});
