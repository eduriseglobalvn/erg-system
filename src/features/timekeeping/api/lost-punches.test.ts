import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ account: "gv1", punchAttempt: vi.fn() }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getCurrentAccountId: () => h.account }));
vi.mock("./timekeeping-api", () => ({ newIdempotencyKey: () => "generated", timekeepingApi: { punchAttempt: h.punchAttempt } }));

import { forgetTap, readLostTaps, rememberTap, sendLostTaps } from "./lost-punches";

beforeEach(() => {
  window.localStorage.clear();
  h.account = "gv1";
  h.punchAttempt.mockReset().mockResolvedValue(undefined);
});

describe("lost punches", () => {
  it("keeps the first time of a punch tried twice, for this account only", () => {
    rememberTap("IN", "k1");
    const [first] = readLostTaps();
    rememberTap("IN", "k1");
    expect(readLostTaps()).toEqual([first]);
    h.account = "gv2";
    expect(readLostTaps()).toEqual([]);
  });

  it("hands the taps over once and forgets them", async () => {
    rememberTap("IN", "k1");
    rememberTap("OUT", "k2");
    await sendLostTaps();
    expect(h.punchAttempt.mock.calls.map(([tap, key]) => [(tap as { direction: string }).direction, key])).toEqual([["IN", "k1"], ["OUT", "k2"]]);
    expect(readLostTaps()).toEqual([]);
  });

  it("keeps a tap while the server cannot be reached and drops one it refuses for good", async () => {
    rememberTap("IN", "k1");
    h.punchAttempt.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await sendLostTaps();
    expect(readLostTaps()).toHaveLength(1);
    h.punchAttempt.mockRejectedValueOnce(Object.assign(new Error("too old"), { status: 400 }));
    await sendLostTaps();
    expect(readLostTaps()).toEqual([]);
  });

  it("forgets a tap the punch itself delivered", () => {
    rememberTap("IN", "k1");
    forgetTap("k1");
    expect(readLostTaps()).toEqual([]);
  });
});
