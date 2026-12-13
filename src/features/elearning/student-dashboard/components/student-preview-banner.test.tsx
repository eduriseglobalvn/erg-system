import { render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";

import { beginPreviewStudent, endPreviewStudent } from "@/platform/auth/api/auth-token-storage";

import { StudentPreviewBanner } from "./student-preview-banner";

afterEach(() => endPreviewStudent());

it("shows the test-student notice only while a preview slot is open", () => {
  const { unmount } = render(<StudentPreviewBanner />);
  expect(screen.queryByText(/Học sinh thử/)).toBeNull();
  unmount();

  beginPreviewStudent("c1", "6A");
  render(<StudentPreviewBanner />);
  expect(screen.getByText(/Học sinh thử – lớp 6A/)).toBeTruthy();
  expect(screen.getByRole("button", { name: "Làm lại từ đầu" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Về trang giáo viên" })).toBeTruthy();
});
