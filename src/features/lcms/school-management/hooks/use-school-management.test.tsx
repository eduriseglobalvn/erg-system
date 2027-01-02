import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { classLogQueryKeys } from "@/features/class-log/api/class-log-query-keys";
import { useSchoolManagement } from "@/features/lcms/school-management/hooks/use-school-management";
import { getSchoolOperations, updateSchool } from "@/features/lcms/school-management/api/school-management-api";
import { ApiClientError } from "@/lib/api-client";
import { emptySchoolDraft } from "@/features/lcms/school-management/types/school-draft";
import { lmsAssignmentReadQueryKeys } from "@/features/lms/api/lms-assignment-command-query";

vi.mock("@/features/lcms/school-management/api/school-management-api", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  getSchoolDirectory: vi.fn().mockResolvedValue({ items: [{ id: "a" }, { id: "b" }] }),
  getSchoolOperations: vi.fn().mockResolvedValue(null),
  bulkEnrollSchoolStudents: vi.fn().mockResolvedValue({ items: [] }),
  updateAcademicYear: vi.fn().mockResolvedValue({}),
  updateSchool: vi.fn().mockRejectedValue(new (await import("@/lib/api-client")).ApiClientError("moved", "CONFLICT", 409, "SCHOOL_LOCATION_CHANGED")),
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => window.sessionStorage.clear());

describe("useSchoolManagement selection", () => {
  it("opens the next school page on the school picked last when the link names none", async () => {
    const first = renderHook(() => useSchoolManagement(null), { wrapper });
    await waitFor(() => expect(first.result.current.selectedSchoolId).toBe("a")); // default: first school
    act(() => first.result.current.setSelectedSchoolId("b"));
    first.unmount();

    const next = renderHook(() => useSchoolManagement(null), { wrapper });
    expect(next.result.current.selectedSchoolId).toBe("b");
    next.unmount();
    expect(renderHook(() => useSchoolManagement("a"), { wrapper }).result.current.selectedSchoolId).toBe("a"); // the URL wins
  });

  it("falls back to the default when the remembered school is gone", async () => {
    window.sessionStorage.setItem("erg.lcms.last-school:anonymous", "deleted");
    const { result } = renderHook(() => useSchoolManagement(null), { wrapper });
    await waitFor(() => expect(result.current.selectedSchoolId).toBe("a"));
  });

  it("keeps a manual selection until the URL school actually changes", async () => {
    const { result, rerender } = renderHook(({ id }) => useSchoolManagement(id), { initialProps: { id: "a" }, wrapper });
    expect(result.current.selectedSchoolId).toBe("a");

    act(() => result.current.setSelectedSchoolId("b"));
    rerender({ id: "a" });
    await waitFor(() => expect(result.current.selectedSchoolId).toBe("b"));

    rerender({ id: "c" });
    await waitFor(() => expect(result.current.selectedSchoolId).toBe("c"));
  });
});

describe("useSchoolManagement school year", () => {
  it("drops the week numbers and PPCT read before the first day of the year was changed", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSchoolManagement("a"), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });

    await act(() => result.current.updateYear("y1", 1, { startsOn: "2026-09-07" }));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: classLogQueryKeys.all });
  });
});

describe("useSchoolManagement roster changes", () => {
  it("drops the teacher class workspace cache so the class list shows the new roster at once", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSchoolManagement("a"), {
      wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>,
    });

    await act(() => result.current.enrollStudentsInClass(["s1"], "c1"));

    expect(invalidate).toHaveBeenCalledWith({ queryKey: lmsAssignmentReadQueryKeys.classWorkspaceRoot });
    // A roster change moves no punch site.
    expect(invalidate).not.toHaveBeenCalledWith({ queryKey: ["timekeeping", "admin", "config"] });
  });
});

describe("useSchoolManagement saving a school changed elsewhere", () => {
  // The step with its own banner asks for no toast; a screen without one must still be told.
  it.each([[{ conflictShownHere: true }, 0], [undefined, 1]] as const)("with %o raises %i toast(s)", async (options, toasts) => {
    const error = vi.spyOn(toast, "error").mockClear();
    const { result } = renderHook(() => useSchoolManagement("a"), { wrapper });
    await act(async () => { await result.current.saveSchool(emptySchoolDraft, "a", options).catch(() => {}); });
    expect(error).toHaveBeenCalledTimes(toasts);
  });
});

describe("useSchoolManagement saving", () => {
  it("gives a taken name its own code", async () => {
    vi.mocked(updateSchool).mockRejectedValueOnce(new ApiClientError("Tên trường đã tồn tại", "CONFLICT", 409, "CONFLICT"));
    const { result } = renderHook(() => useSchoolManagement("a"), { wrapper });
    let refusal: unknown;
    await act(async () => { await result.current.saveSchool(emptySchoolDraft, "a", { conflictShownHere: true }).catch((reason) => { refusal = reason; }); });
    expect(refusal).toMatchObject({ code: "SCHOOL_NAME_TAKEN", status: 409 });
  });

  // The screen says a taken name at its field; the server's own rules still need the toast.
  it.each([["Tên trường đã tồn tại", 0], ["School type cannot change while active classes exist.", 1]] as const)("«%s» raises %i toast(s) on a screen with its own banner", async (message, toasts) => {
    vi.mocked(updateSchool).mockRejectedValueOnce(new ApiClientError(message, "CONFLICT", 409, "CONFLICT"));
    const error = vi.spyOn(toast, "error").mockClear();
    const { result } = renderHook(() => useSchoolManagement("a"), { wrapper });
    await act(async () => { await result.current.saveSchool(emptySchoolDraft, "a", { conflictShownHere: true }).catch(() => {}); });
    expect(error).toHaveBeenCalledTimes(toasts);
  });

  // A school past the directory's first page: its version and its location's revision come from the same record.
  it("sends the version and the revision of the school that was read, listed or not", async () => {
    vi.mocked(getSchoolOperations).mockResolvedValueOnce({ id: "z", version: 7, classes: [], location: { siteId: "s", lat: 10.5, lng: 106.5, radiusM: 100, revision: "r9" } } as never);
    vi.mocked(updateSchool).mockClear().mockResolvedValueOnce({ id: "z" } as never);
    const { result } = renderHook(() => useSchoolManagement("z"), { wrapper });
    await waitFor(() => expect(result.current.selectedSchool?.version).toBe(7));
    await act(async () => { await result.current.saveSchool({ ...emptySchoolDraft, lat: "10.5", lng: "106.5" }, "z"); });
    expect(updateSchool).toHaveBeenCalledWith("z", 7, expect.anything(), expect.objectContaining({ revision: "r9" }));
  });

  it("makes the punch settings read the sites again after a school is saved", async () => {
    vi.mocked(updateSchool).mockResolvedValueOnce({ id: "a" } as never);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidate = vi.spyOn(client, "invalidateQueries");
    const { result } = renderHook(() => useSchoolManagement("a"), { wrapper: ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
    await act(async () => { await result.current.saveSchool(emptySchoolDraft, "a"); });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["timekeeping", "admin", "config"] });
  });
});
