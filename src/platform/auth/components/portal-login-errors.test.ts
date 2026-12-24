import { describe, expect, it, vi } from "vitest";

import { ApiClientError } from "@/lib/api-client";
import { getFriendlyAuthErrorMessage, safely } from "@/platform/auth/components/portal-login-controller";

const msg = (error: unknown) => getFriendlyAuthErrorMessage(error, "fallback");

const blocked = "Tài khoản đã bị khoá, liên hệ quản trị.";
const temporary = (minutes: number | "ít") => `Tạm khoá do sai nhiều lần, thử lại sau ${minutes} phút hoặc nhờ giáo viên/quản trị mở khoá.`;
const tempLock = (details?: Record<string, unknown>) => new ApiClientError("account temporarily locked", "ACCOUNT_TEMPORARILY_LOCKED", 423, details);

describe("login lockout and rate-limit messages", () => {
  it("tells an admin-blocked account (ACCOUNT_LOCKED 403) to contact an admin, with no wait time", () => {
    for (const details of [undefined, { retryAfterSeconds: 300 }]) {
      expect(msg(new ApiClientError("account locked", "ACCOUNT_LOCKED", 403, details))).toBe(blocked);
    }
  });

  it("shows the minutes left on a temporary lock (423)", () => {
    expect(msg(tempLock({ retryAfterSeconds: 300 }))).toBe(temporary(5));
    expect(msg(tempLock({ retryAfterSeconds: 241 }))).toBe(temporary(5));
    expect(msg(tempLock({ retryAfterSeconds: 1 }))).toBe(temporary(1));
  });

  it("says 'ít phút' when a temporary lock has no usable retry seconds", () => {
    for (const details of [undefined, { retryAfterSeconds: "abc" }, { retryAfterSeconds: 0 }, { retryAfterSeconds: -5 }]) {
      expect(msg(tempLock(details))).toBe(temporary("ít"));
    }
    expect(msg(new ApiClientError("x", "HTTP_423", 423))).toBe(temporary("ít"));
  });

  it("maps AUTH_TOO_MANY_ATTEMPTS to a too-many-attempts message", () => {
    expect(msg(new ApiClientError("too many login attempts", "AUTH_TOO_MANY_ATTEMPTS", 429))).toContain("quá nhiều lần");
  });

  it("maps a load 429 (password hashing busy, nginx limit) to the 'system busy' message with seconds", () => {
    expect(msg(new ApiClientError("busy", "AUTH_PASSWORD_HASH_BUSY", 429, { retryAfterSeconds: 2 }))).toBe("Hệ thống đang đông, vui lòng thử lại sau 2 giây");
    expect(msg(new ApiClientError("x", "HTTP_429", 429, { retryAfterSeconds: 1 }))).toBe("Hệ thống đang đông, vui lòng thử lại sau 1 giây");
  });

  it("shows the wait time in minutes when the backend sends retry seconds", () => {
    expect(msg(new ApiClientError("x", "AUTH_TOO_MANY_ATTEMPTS", 429, { retryAfterSeconds: 61 }))).toContain("Thử lại sau 2 phút");
  });

  it("shows the device-limit refusal with what the student can do", () => {
    const server = "Tài khoản đang đăng nhập trên 4 thiết bị. Hãy đăng xuất ở một thiết bị cũ, hoặc nhờ giáo viên chủ nhiệm duyệt thiết bị này.";
    expect(msg(new ApiClientError(server, "DEVICE_LIMIT_EXCEEDED", 409))).toBe(server);
    expect(msg(new ApiClientError("", "DEVICE_LIMIT_EXCEEDED", 409))).toContain("giáo viên chủ nhiệm duyệt");
  });

  it("says 'ít phút' for too many attempts without retry seconds", () => {
    expect(msg(new ApiClientError("x", "AUTH_TOO_MANY_ATTEMPTS", 429))).toContain("Vui lòng thử lại sau ít phút.");
  });

  it("keeps lock errors on the form and sends only a real 403 to access denied", async () => {
    const run = async (error: ApiClientError) => {
      const setNotice = vi.fn();
      const onAccessDenied = vi.fn();
      await safely({ setNotice } as unknown as Parameters<typeof safely>[0], () => Promise.reject(error), onAccessDenied);
      return { setNotice, onAccessDenied };
    };

    for (const [error, message] of [
      [new ApiClientError("x", "ACCOUNT_LOCKED", 403), blocked],
      [tempLock(), temporary("ít")],
    ] as const) {
      const { setNotice, onAccessDenied } = await run(error);
      expect(onAccessDenied).not.toHaveBeenCalled();
      expect(setNotice).toHaveBeenCalledWith({ tone: "error", message });
    }

    expect((await run(new ApiClientError("x", "FORBIDDEN", 403))).onAccessDenied).toHaveBeenCalled();
  });
});
