import { expect, it } from "vitest";

import { sanitizeLocalRedirect } from "@/platform/auth/utils/auth-redirects";
import { sanitizeRedirect } from "@/platform/auth/components/portal-login-controller";

it("rejects open-redirect shapes browsers treat as another origin", () => {
  expect(sanitizeRedirect("/" + String.fromCharCode(92) + "evil.com", "/home")).toBe("/home");
  expect(sanitizeRedirect("//evil.com", "/home")).toBe("/home");
  expect(sanitizeRedirect("https://evil.com", "/home")).toBe("/home");
  expect(sanitizeRedirect("/teacher/home", "/")).toBe("/teacher/home");
});

it("returns to the scanned AMS label after sign-in", () => {
  const token = "AAAAAAAAAAAAAAAAAAAAAA";
  const requested = new URLSearchParams(`redirect=${encodeURIComponent(`/t/${token}`)}`).get("redirect");
  expect(sanitizeLocalRedirect(requested)).toBe(`/t/${token}`);
  expect(sanitizeRedirect(requested, "/home")).toBe(`/t/${token}`);
});
