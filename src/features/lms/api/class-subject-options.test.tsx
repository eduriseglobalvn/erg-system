import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { expect, test, vi } from "vitest";

const allocations = vi.hoisted(() => ({ rows: [] as { classId: string; subjectIds: string[] }[] }));

vi.mock("@/lib/api-client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiRequest: async (url: string) => url.includes("class-subjects")
    ? { allocations: allocations.rows }
    : { subjects: [{ levels: [], subject: { code: "TIN", id: "tin", name: "Tin học" } }, { levels: [], subject: { code: "IC3", id: "ic3", name: "IC3" } }] },
}));

const { useClassSubjectOptions } = await import("./class-subject-options");

async function options() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useClassSubjectOptions("school-1", "6a1"), { wrapper });
  await waitFor(() => expect(result.current.isLoading).toBe(false));
  return result.current.options.map((item) => item.name);
}

test("lists the class's own subjects, or every subject when the school assigned none", async () => {
  allocations.rows = [{ classId: "6a1", subjectIds: ["ic3"] }];
  expect(await options()).toEqual(["IC3"]);
  allocations.rows = [{ classId: "6a2", subjectIds: ["ic3"] }];
  expect(await options()).toEqual(["Tin học", "IC3"]);
});
