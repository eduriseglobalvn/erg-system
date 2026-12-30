import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, it, vi } from "vitest";

import type { ScoreBoardStudent } from "@/features/lms/api/lms-class-score-board-api";

import { useTermAttendance } from "./use-term-attendance";

const api = vi.hoisted(() => ({ loadClassYear: vi.fn() }));
vi.mock("@/features/class-log/api/class-log-api", async (original) => ({
  ...(await original<typeof import("@/features/class-log/api/class-log-api")>()), loadClassYear: api.loadClassYear,
}));
vi.mock("@/domain/formatters/format-date", async (original) => ({
  ...(await original<typeof import("@/domain/formatters/format-date")>()), todayInput: () => "2026-11-20",
}));

const period = (date: string, subjectId: string, absent: string[] = []) => ({
  absentees: absent.map((studentId) => ({ excused: false, studentId })), date, eventId: `${subjectId}-${date}`, happened: true, periodNo: 1, subjectId, subjectName: subjectId,
});

it("one request for the term: every subject, only this term's periods, school week numbers", async () => {
  api.loadClassYear.mockResolvedValue({
    from: "2026-08-31", to: "2027-05-31",
    periods: [period("2026-08-31", "toan"), period("2026-09-07", "toan", ["s1"]), period("2026-11-20", "anh"), period("2026-11-23", "toan")],
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const { result } = renderHook(() => useTermAttendance("c1", [{ id: "s1", fullName: "An" } as unknown as ScoreBoardStudent], true), {
    wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
  });
  await waitFor(() => expect(result.current.columns).toHaveLength(2));
  expect(api.loadClassYear).toHaveBeenCalledTimes(1);
  expect(result.current.marksOf("s1")).toEqual(["K", "x"]);
  expect(result.current.weeks.map((week) => week.label)).toEqual(["Tuần 2", "Tuần 12"]);
});
