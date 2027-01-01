import { expect, it, vi } from "vitest";

import { loadLmsAssignmentProgressRoster } from "./lms-assignment-progress-api";

const graphQlRequest = vi.hoisted(() => vi.fn(async (_options: { query: unknown; optionalFields?: string[] }) => { throw new Error("stop"); }));
vi.mock("@/lib/graphql-client", () => ({ getDefaultTenantId: () => "t1", graphQlRequest }));

// #697: the minutes are asked for, and a backend without the field must still serve the page.
it("asks for the assignment's minutes as an optional field", async () => {
  await expect(loadLmsAssignmentProgressRoster({ assignmentId: "a1" })).rejects.toThrow("stop");
  const options = graphQlRequest.mock.calls[0][0];
  expect(String(options.query)).toContain("maxDurationMinutes");
  expect(options.optionalFields).toEqual(["maxDurationMinutes"]);
});
