import { describe, expect, it } from "vitest";

import { amsErrorMessage } from "@/features/ams/utils/ams-errors";
import { ApiClientError } from "@/lib/api-client/errors";

describe("amsErrorMessage", () => {
  it("maps known codes", () => {
    expect(amsErrorMessage(new ApiClientError("x", "AMS_DRIVE_NOT_CONFIGURED", 503), "f")).toContain("Google Drive");
    expect(amsErrorMessage(new ApiClientError("x", "AMS_ASSET_IN_MOVEMENT", 409), "f")).toContain("phiếu khác");
  });
  it("falls back to the server message, then the fallback", () => {
    expect(amsErrorMessage(new ApiClientError("Từ máy chủ", "AMS_X", 400), "f")).toBe("Từ máy chủ");
    expect(amsErrorMessage(new Error("boom"), "f")).toBe("f");
  });
});
