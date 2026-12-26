import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { eveAt, eveSeen, markEveSeen } from "./new-year-eve";
import { setSeasonPreview } from "./season-preview";

const ZERO = Date.UTC(2026, 11, 31, 17); // 00:00 1/1/2027 in Vietnam
const ID = "2027-01-01";

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("eveAt", () => {
  it.each(["Asia/Ho_Chi_Minh", "America/New_York"])("reads Vietnam time whatever the device zone (%s)", (zone) => {
    vi.stubEnv("TZ", zone);
    expect(eveAt(ZERO - 10_000)).toMatchObject({ id: ID, at: ZERO, state: "before", words: ["2027"], title: "Chúc mừng năm mới 2027" });
    expect(eveAt(ZERO - 61 * 60_000)).toBeNull();
    expect(eveAt(ZERO - 60 * 60_000)?.state).toBe("before");
    expect(eveAt(ZERO)?.state).toBe("after");
    expect(eveAt(Date.UTC(2027, 0, 3, 16, 59))?.state).toBe("after");
    expect(eveAt(Date.UTC(2027, 0, 3, 17))).toBeNull();
  });

  it("works for any year", () => {
    expect(eveAt(Date.UTC(2030, 11, 31, 16, 45))).toMatchObject({ id: "2031-01-01", at: Date.UTC(2030, 11, 31, 17), state: "before" });
  });
});

describe("seen", () => {
  it("is kept per account", () => {
    markEveSeen(ID, "a");
    expect(eveSeen(ID, "a")).toBe(true);
    expect(eveSeen(ID, "b")).toBe(false);
  });

  it("a show watched signed out covers the next account of the tab, not the one after", () => {
    markEveSeen(ID, "");
    expect(eveSeen(ID, "")).toBe(true);
    expect(eveSeen(ID, "a")).toBe(true);
    expect(eveSeen(ID, "a")).toBe(true);
    expect(eveSeen(ID, "b")).toBe(false);
  });

  it("never throws when storage does", () => {
    const fail = () => {
      throw new Error("blocked");
    };
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(fail);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(fail);
    markEveSeen(ID, "a");
    expect(eveSeen(ID, "a")).toBe(false);
  });

  it("is neither read nor written while previewing", () => {
    markEveSeen(ID, "a");
    setSeasonPreview({ event: "tet", phase: "day", date: 1, time: null, setTime: () => {} }, (url) => url);
    markEveSeen(ID, "b");
    expect(eveSeen(ID, "a")).toBe(false);
    setSeasonPreview(null, (url) => url);
    expect(eveSeen(ID, "b")).toBe(false);
  });
});
