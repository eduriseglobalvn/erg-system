import { describe, expect, it, vi } from "vitest";

import { timekeepingAdminApi } from "./timekeeping-admin-api";

const request = vi.hoisted(() => vi.fn());
vi.mock("@/lib/api/create-api-client", () => ({ createApiClient: () => ({ request }) }));

describe("timekeepingAdminApi.remind", () => {
  it("posts the people with the press's Idempotency-Key", () => {
    timekeepingAdminApi.remind(["u1"], "key-1");
    expect(request).toHaveBeenCalledWith(expect.any(String), { method: "POST", headers: { "Idempotency-Key": "key-1" }, body: JSON.stringify({ userIds: ["u1"] }) });
  });
});
