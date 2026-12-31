import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiClientError, loadStudentErrorWording, studentErrorWording } from "@/lib/api-client/errors";
import { studentErrorText, vietnameseErrorMessage } from "@/lib/api-client/student-error-text";

const go = (path: string) => window.history.replaceState(null, "", path);

describe("errors a student reads", () => {
  afterEach(() => go("/"));

  it("keeps a Vietnamese message from the server", () => {
    expect(vietnameseErrorMessage("Bài đã khóa", 400)).toBe("Bài đã khóa");
  });

  it("translates a known English message", () => {
    expect(vietnameseErrorMessage("attempt already submitted", 400)).toContain("đã được nộp");
    expect(vietnameseErrorMessage("Assignment is past due", 400)).toContain("hết hạn");
  });

  it("never returns English for an unknown message", () => {
    for (const status of [0, 400, 401, 403, 404, 409, 429, 500, 503]) {
      expect(vietnameseErrorMessage("Something odd happened", status)).toMatch(/[ạảãâăêôơưđáàéèíìóòúù]/i);
    }
  });

  it("an API error on a student screen carries Vietnamese and keeps the server text aside", async () => {
    go("/student/assignments");
    loadStudentErrorWording();
    await vi.waitFor(() => expect(studentErrorWording.message).toBe(vietnameseErrorMessage));
    const error = new ApiClientError("attempt already submitted", "BAD_REQUEST", 400);
    expect(error.message).toContain("đã được nộp");
    expect(error.serverMessage).toBe("attempt already submitted");
  });

  it("an API error on a staff screen is unchanged", () => {
    go("/admin/classes");
    expect(new ApiClientError("attempt already submitted", "BAD_REQUEST", 400).message).toBe("attempt already submitted");
  });

  it("an English error thrown by client code is replaced by what failed", () => {
    expect(studentErrorText(new Error("Start attempt response is missing attemptId."), "Không thể bắt đầu lượt làm.")).toBe("Không thể bắt đầu lượt làm.");
    expect(studentErrorText(new Error("Mất kết nối"), "x")).toBe("Mất kết nối");
    expect(studentErrorText(null, "Nộp bài không thành công.")).toBe("Nộp bài không thành công.");
  });
});
