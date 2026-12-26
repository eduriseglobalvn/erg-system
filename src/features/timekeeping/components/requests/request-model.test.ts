import { describe, expect, it } from "vitest";

import { ApiClientError } from "@/lib/api-client/errors";
import { requestErrorText } from "./request-model";

describe("requestErrorText", () => {
  it("does not show the client's English timeout text", () => {
    expect(requestErrorText(new ApiClientError("API request timed out after 15000ms.", "REQUEST_TIMEOUT", 408))).toMatch(/Không kết nối được máy chủ/);
  });

  it("keeps the server's message for other 4xx answers", () => {
    expect(requestErrorText(new ApiClientError("Trùng ngày", "OVERLAP", 409))).toBe("Trùng ngày");
  });
});
