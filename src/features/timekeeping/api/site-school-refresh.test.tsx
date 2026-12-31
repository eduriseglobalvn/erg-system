import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { useDeleteSite, useSaveSite } from "./timekeeping-config-query";

vi.mock("./timekeeping-admin-api", () => ({ timekeepingAdminApi: { saveSite: async () => ({}), deleteSite: async () => null } }));

it.each([
  ["saving", () => useSaveSite(), { body: {} }],
  ["deleting", () => useDeleteSite(), "s1"],
])("reloads the school's data after %s a site, so the school form shows the same place", async (_what, useIt, input) => {
  const client = new QueryClient();
  const invalidate = vi.spyOn(client, "invalidateQueries");
  const { result } = renderHook(() => useIt(), { wrapper: ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider> });
  await (result.current.mutateAsync as (value: unknown) => Promise<unknown>)(input);
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ["lcms", "school-management"] });
});
