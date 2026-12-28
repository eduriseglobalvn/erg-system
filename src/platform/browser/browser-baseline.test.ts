import { describe, expect, it } from "vitest";

import { ensureUsableStorage, fillMissingMethods } from "./browser-baseline";

describe("ensureUsableStorage", () => {
  it("replaces storage the browser blocks with one that works until the page closes", () => {
    const blocked = {} as Window;
    for (const name of ["localStorage", "sessionStorage"]) {
      Object.defineProperty(blocked, name, { configurable: true, get() { throw new DOMException("Access is denied", "SecurityError"); } });
    }

    ensureUsableStorage(blocked);
    blocked.localStorage.setItem("a", "1");

    expect(blocked.localStorage.getItem("a")).toBe("1");
    expect(blocked.localStorage.length).toBe(1);
    expect(blocked.sessionStorage.getItem("a")).toBeNull();
    blocked.localStorage.removeItem("a");
    expect(blocked.localStorage.getItem("a")).toBeNull();
  });

  it("keeps a storage that works", () => {
    const before = window.localStorage;
    ensureUsableStorage(window);
    expect(window.localStorage).toBe(before);
  });
});

describe("fillMissingMethods", () => {
  it("adds only what is missing", () => {
    type Filled = { at: (index: number) => unknown; findLast: (test: (value: number) => boolean) => unknown; findLastIndex: (test: (value: number) => boolean) => number };
    const proto = {} as Filled;
    const kept = () => true;
    const objectCtor = { hasOwn: kept };
    fillMissingMethods(proto, {}, objectCtor);
    const list = Object.assign(Object.create(proto) as Filled, { 0: 1, 1: 2, 2: 3, length: 3 });

    expect(list.at(-1)).toBe(3);
    expect(list.at(0)).toBe(1);
    expect(list.at(5)).toBeUndefined();
    expect(list.findLast((value) => value < 3)).toBe(2);
    expect(list.findLastIndex((value) => value > 9)).toBe(-1);
    expect(objectCtor.hasOwn).toBe(kept);
  });
});
