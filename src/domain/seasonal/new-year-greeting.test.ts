import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { logoutAccount } from "@/platform/auth/api/auth-storage";

import { greetingOwed, greetingShown, oweGreeting } from "./new-year-season";

let written: string[] = [];

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2027, 0, 1, 9));
  written = [];
  const set = Object.getOwnPropertyDescriptor(Document.prototype, "cookie")!.set!;
  vi.spyOn(document, "cookie", "set").mockImplementation((value) => {
    written.push(value);
    set.call(document, value);
  });
});

afterEach(() => {
  greetingShown();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe("the greeting owed after a sign-in", () => {
  it("is a ten-minute cookie that survives a fresh page load and is spent once", async () => {
    oweGreeting();
    expect(written[0]).toBe("erg-ny-greet=1;path=/;max-age=600;samesite=lax");
    vi.resetModules();
    const fresh = await import("./new-year-season");
    expect(fresh.greetingOwed()).toBe(true);
    fresh.greetingShown();
    expect(document.cookie).not.toContain("erg-ny-greet");
    expect(fresh.greetingOwed()).toBe(false);
  });

  it("is shared across erg.edu.vn hosts only", () => {
    vi.stubGlobal("location", { hostname: "auth.erg.edu.vn", protocol: "https:" });
    oweGreeting();
    expect(written.at(-1)).toContain(";domain=.erg.edu.vn;secure");
    vi.stubGlobal("location", { hostname: "erg.edu.vn.example.com", protocol: "https:" });
    oweGreeting();
    expect(written.at(-1)).not.toContain("domain=");
  });

  it("is cleared by signing out and never set before the holiday", () => {
    oweGreeting();
    logoutAccount();
    expect(greetingOwed()).toBe(false);
    vi.setSystemTime(new Date(2026, 11, 30, 9));
    oweGreeting();
    expect(greetingOwed()).toBe(false);
  });
});
