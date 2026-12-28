import { beforeEach, describe, expect, it, vi } from "vitest";

const h = vi.hoisted(() => ({ confirm: vi.fn(), today: "2026-11-10" }));
vi.mock("@/platform/auth/api/auth-storage", () => ({ getCurrentAccountId: () => "gv1" }));
vi.mock("@/domain/formatters/format-date", () => ({ todayInput: () => h.today }));
vi.mock("./class-log-api", () => ({ confirmLessonLogWeek: h.confirm }));

import { queueConfirm, replayConfirms, unanswered } from "./queued-confirms";

beforeEach(() => {
  window.localStorage.clear();
  h.today = "2026-11-10";
  h.confirm.mockReset().mockResolvedValue({});
});

describe("queued week confirms", () => {
  it("sends a week once, even when it was pressed twice", async () => {
    queueConfirm("2026-11-09");
    queueConfirm("2026-11-09");
    expect(await replayConfirms()).toEqual({ confirmed: ["2026-11-09"], refused: [] });
    expect(await replayConfirms()).toEqual({ confirmed: [], refused: [] });
    expect(h.confirm).toHaveBeenCalledTimes(1);
  });

  it("does not send one from an earlier day: it would confirm lessons the teacher has not seen", async () => {
    queueConfirm("2026-11-09");
    h.today = "2026-11-11";
    expect(await replayConfirms()).toEqual({ confirmed: [], refused: ["2026-11-09"] });
    expect(h.confirm).not.toHaveBeenCalled();
  });

  it("stays queued while the server cannot be reached and is handed back when refused", async () => {
    queueConfirm("2026-11-09");
    h.confirm.mockRejectedValueOnce(Object.assign(new Error("x"), { status: 503 }));
    expect(await replayConfirms()).toEqual({ confirmed: [], refused: [] });
    h.confirm.mockRejectedValueOnce(Object.assign(new Error("x"), { status: 409 }));
    expect(await replayConfirms()).toEqual({ confirmed: [], refused: ["2026-11-09"] });
  });

  it("tells a lost connection from an answer", () => {
    expect([new TypeError("Failed to fetch"), { status: 0 }, { status: 502 }].every(unanswered)).toBe(true);
    expect([{ status: 400 }, { status: 409 }, { status: 403 }].some(unanswered)).toBe(false);
  });
});
