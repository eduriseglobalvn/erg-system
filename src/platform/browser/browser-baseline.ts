/*
 * Runs before anything else in main.tsx (keep it the first import): fills what some browsers lack at startup.
 * - Site data blocked ("block all cookies"): even reading window.localStorage throws, which left a blank page.
 * - Safari 15.0-15.3 and Chrome 88-91 miss a few small methods the bundle uses; older ones get public/browser-check.js.
 * - Plain http on a host other than localhost (LAN, lms.erg.edu.local), and Safari before 15.4, have no crypto.randomUUID.
 */

function createMemoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(String(key)) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(String(key)); },
    setItem: (key, value) => { values.set(String(key), String(value)); },
  };
}

/** Swaps a blocked storage for one that lasts until the page is closed, so signing in still works. */
export function ensureUsableStorage(target: Window) {
  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      if (target[name]) continue;
    } catch {
      // blocked: replaced below
    }
    Object.defineProperty(target, name, { configurable: true, value: createMemoryStorage() });
  }
}

function define(target: object, name: string, value: unknown) {
  if (!(name in target)) Object.defineProperty(target, name, { configurable: true, value, writable: true });
}

export function fillMissingMethods(arrayProto: object = Array.prototype, stringProto: object = String.prototype, objectCtor: object = Object) {
  function at(this: ArrayLike<unknown>, index: number) {
    const position = Math.trunc(index) || 0;
    return this[position < 0 ? this.length + position : position];
  }
  function findLastIndex(this: ArrayLike<unknown>, test: (value: unknown, index: number, all: unknown) => unknown, self?: unknown) {
    for (let index = this.length - 1; index >= 0; index -= 1) if (test.call(self, this[index], index, this)) return index;
    return -1;
  }
  define(arrayProto, "at", at);
  define(stringProto, "at", at);
  define(arrayProto, "findLastIndex", findLastIndex);
  define(arrayProto, "findLast", function (this: ArrayLike<unknown>, test: Parameters<typeof findLastIndex>[0], self?: unknown) {
    return this[findLastIndex.call(this, test, self)];
  });
  define(objectCtor, "hasOwn", (value: object, key: PropertyKey) => Object.prototype.hasOwnProperty.call(value, key));
}

export function fillRandomUuid(target: object = globalThis.crypto) {
  define(target, "randomUUID", () => {
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // version 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // RFC 4122 variant
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
    return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
  });
}

if (typeof window !== "undefined") ensureUsableStorage(window);
fillMissingMethods();
if (globalThis.crypto) fillRandomUuid();
