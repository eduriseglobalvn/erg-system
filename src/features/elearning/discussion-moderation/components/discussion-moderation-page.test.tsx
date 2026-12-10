import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { LmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";
import { DiscussionModerationPage } from "./discussion-moderation-page";

const api = vi.hoisted(() => ({ classes: vi.fn(), feed: vi.fn(), reply: vi.fn() }));
vi.mock("@/features/elearning/discussion-moderation/api/discussion-moderation-api", async (original) => ({
  ...(await original<object>()),
  loadModerationClasses: api.classes,
  loadModerationFeed: api.feed,
  replyDiscussionAsTeacher: api.reply,
}));

beforeEach(() => {
  api.classes.mockResolvedValue([{ id: "a1", name: "Lớp 6A5" }, { id: "b1", name: "Lớp 7A1" }]);
  api.feed.mockResolvedValue({ items: [] });
  api.reply.mockResolvedValue({});
});

describe("DiscussionModerationPage class scope (BUG-UI-004)", () => {
  it("opens on the class picked in the teacher top bar", async () => {
    const shell = { selectedClass: { id: "b1" } } as unknown as LmsTeacherShellController;
    renderWithQuery(<LmsTeacherShellContext.Provider value={shell}><DiscussionModerationPage portal="lms" /></LmsTeacherShellContext.Provider>);
    expect(await screen.findByText("Lớp 7A1")).toBeTruthy();
    expect(api.feed).toHaveBeenCalledWith("lms", "b1", expect.anything());
    expect(api.feed).not.toHaveBeenCalledWith("lms", "a1", expect.anything());
  });

  it("falls back to the first class without a shell (admin)", async () => {
    renderWithQuery(<DiscussionModerationPage portal="lcms" />);
    expect(await screen.findByText("Lớp 6A5")).toBeTruthy();
    expect(api.feed).toHaveBeenCalledWith("lcms", "a1", expect.anything());
  });
});

const comment = (id: string, extra: object = {}) => ({
  authorInitials: "HV", authorName: "Học viên", content: `Nội dung ${id}`, createdAt: null, deleted: false,
  hasMoreReplies: false, hidden: false, id, replies: [], replyCount: 0, ...extra,
});

describe("DiscussionModerationPage replies and deleted comments (BUG-051)", () => {
  beforeEach(() => {
    api.feed.mockResolvedValue({ items: [{
      authorInitials: "HV", authorName: "Học viên", commentCount: 2, comments: [
        comment("c1", { replies: [comment("c1-r1")] }),
        comment("c2", { content: null, deleted: true }),
      ], content: "Câu hỏi", createdAt: null, hasMoreComments: false, hidden: false, id: "p1", title: null,
    }] });
  });

  it("shows the placeholder in place of a deleted comment, without its menu or reply box", async () => {
    renderWithQuery(<DiscussionModerationPage portal="lms" />);
    expect(await screen.findByText("Giáo viên đã xoá bình luận do vi phạm")).toBeTruthy();
    // post + c1 + c1-r1 have menus; the deleted c2 has none
    expect(screen.getAllByRole("button", { name: /Tuỳ chọn/ })).toHaveLength(3);
    expect(screen.getAllByRole("button", { name: "Trả lời" })).toHaveLength(1);
  });

  it("sends a teacher reply under the student comment", async () => {
    renderWithQuery(<DiscussionModerationPage portal="lms" />);
    fireEvent.click(await screen.findByRole("button", { name: "Trả lời" }));
    fireEvent.change(screen.getByLabelText("Câu trả lời của giáo viên"), { target: { value: "  Em xem lại bước 2 nhé " } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith("lms", "p1", "c1", "Em xem lại bước 2 nhé"));
  });
});
