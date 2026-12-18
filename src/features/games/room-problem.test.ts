import { describe, expect, it } from "vitest";

import { joinErrorText, roomProblem } from "@/features/games/room-problem";
import { applyServerMessage, initialRoomViewState, type RoomViewState } from "@/features/games/room-state";
import { ApiClientError } from "@/lib/api-client";

const refusedWith = (code: string, connection: RoomViewState["connection"] = "open") =>
  applyServerMessage({ ...initialRoomViewState, connection }, { type: "error", data: { code, message: "x" } } as never, 0);

describe("why a student cannot get in", () => {
  it("tells a started game from a broken network", () => {
    expect(joinErrorText(new ApiClientError("The game already started", "CONFLICT", 409))).toContain("đã bắt đầu");
    expect(joinErrorText(new ApiClientError("offline", "NETWORK_ERROR", 0))).toContain("mạng");
    expect(joinErrorText(new ApiClientError("boom", "INTERNAL", 500))).toContain("500");
  });

  it("names the reason the server refused the room instead of waiting for ever", () => {
    expect(roomProblem(refusedWith("NOT_FOUND"))?.title).toBe("Phòng đã đóng");
    expect(roomProblem(refusedWith("REPLACED", "failed"))?.title).toContain("máy khác");
    expect(roomProblem(refusedWith("LATE_JOIN_CLOSED", "failed"))?.text).toContain("đã bắt đầu");
  });

  it("says the live connection is blocked only when the room never opened", () => {
    const failed: RoomViewState = { ...initialRoomViewState, connection: "failed" };
    expect(roomProblem(failed)?.title).toContain("kết nối trực tiếp");
    expect(roomProblem({ ...failed, phase: "RUNNING" })).toBeNull();
    expect(roomProblem({ ...initialRoomViewState, connection: "connecting" })).toBeNull();
  });

  it("forgets the reason once the room opens", () => {
    const back = applyServerMessage(refusedWith("REPLACED", "failed"), { type: "room.state", seq: 1, data: { phase: "LOBBY", serverNow: 0, screen: "LOBBY" } } as never, 0);
    expect(roomProblem({ ...back, connection: "open" })).toBeNull();
  });
});
