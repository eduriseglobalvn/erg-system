import { QueryClient } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("./attendance-api", () => ({ saveAttendanceAndLog: h.save }));

import { ApiClientError } from "@/lib/api-client/errors";
import type { SaveAttendanceAndLogInput } from "./attendance-model";
import { attendanceOutbox, readAttendanceQueue, replayAttendance } from "./attendance-outbox";
import { attendanceCommand } from "./attendance-offline";

const input = (periodNo: number): SaveAttendanceAndLogInput => ({ eventId: "e1", date: "2026-11-09", periodNo, actualPeriod: 3, comment: "", records: [{ studentId: "s1", status: "ABSENT_UNEXCUSED", seenStatus: "PRESENT" }], expectedVersion: 0 });
const refusal = (code: string, status = 409) => new ApiClientError(code, code, status);

let account = 0;
beforeEach(() => { h.save.mockReset().mockResolvedValue({}); account += 1; });

async function queue(...periods: number[]) {
  const scope = { accountId: `gv${account}`, tenantId: "t1" };
  const outbox = attendanceOutbox(scope)!;
  for (const no of periods) {
    await outbox.execute({ ...attendanceCommand(input(no)), send: () => Promise.reject(new TypeError("Failed to fetch")) });
  }
  return { replay: () => replayAttendance(scope, new QueryClient()), read: () => readAttendanceQueue(scope) };
}

describe("attendance outbox", () => {
  it("keeps a refused save for the teacher and still sends the other periods", async () => {
    const q = await queue(1, 2);
    // by period, not by turn: two saves of the same millisecond have no fixed order
    h.save.mockImplementation((sent: SaveAttendanceAndLogInput) => (sent.periodNo === 1 ? Promise.reject(refusal("STALE_ATTENDANCE")) : Promise.resolve({})));
    expect(await q.replay()).toBe(1);
    expect(h.save).toHaveBeenCalledTimes(2);
    const { refused, waiting } = await q.read();
    expect(waiting).toEqual([]);
    expect(refused.map((r) => r.input.periodNo)).toEqual([1]);
    expect(refused[0]?.input.records).toEqual(input(1).records);
  });

  it("keeps a save waiting while the server cannot be reached", async () => {
    const q = await queue(1);
    h.save.mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await q.replay()).toBe(0);
    expect(await q.read()).toMatchObject({ refused: [], waiting: ["e1:2026-11-09:1"] });
  });
});
