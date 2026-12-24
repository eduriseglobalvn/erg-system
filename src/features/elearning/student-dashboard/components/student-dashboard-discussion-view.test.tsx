import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DiscussionView } from "@/features/elearning/student-dashboard/components/student-dashboard-discussion-view";
import { viCopy } from "@/features/elearning/student-dashboard/components/student-dashboard-workspace.copy";
import type { StudentDiscussionComment, StudentDiscussionFeedPost } from "@/features/elearning/student-dashboard/types/discussion-feed-types";
import { createReactionSummary } from "@/features/elearning/student-dashboard/utils/discussion-feed-state";

function comment(id: string, patch: Partial<StudentDiscussionComment>): StudentDiscussionComment {
  return { attachments: [], authorInitials: "GB", authorName: "Gia Bảo", content: id, createdAtLabel: "hôm qua 21:03", createdAtMs: 0, id, reactions: createReactionSummary(), replies: [], viewerReaction: null, ...patch };
}

// A Toán thread by me with a teacher pick and a 2nd-level reply, a pinned teacher thread, an unanswered Ngữ văn thread.
const sample: StudentDiscussionFeedPost[] = [
  {
    acceptedReplyId: "c-teacher", attachments: [], authorInitials: "MA", authorName: "Minh Anh", className: "7A", createdAtLabel: "hôm qua 20:12", createdAtMs: 3,
    comments: [
      comment("c-gb", { content: "Mình đặt nhân tử chung luôn.", replies: [comment("c-ma", { authorInitials: "MA", authorName: "Minh Anh", content: "À hiểu rồi, cảm ơn @Gia Bảo và cô ạ!" })] }),
      comment("c-teacher", { authorInitials: "TH", authorIsTeacher: true, authorName: "Cô Trần Thị Hạnh", content: "Đặt t = x + 2 thì t(t - 3) = 0." }),
    ],
    content: "Câu 4 trong đề ôn, có cách nào gọn hơn không?", following: false, id: "p-toan", mine: true,
    reactions: createReactionSummary(undefined, { love: 8 }), subject: "Toán", title: "Ôn tập chương 2: câu 4 làm theo cách nào nhanh nhất?", viewerReaction: null,
  },
  { attachments: [], authorInitials: "TH", authorIsTeacher: true, authorName: "Cô Hạnh", className: "7A", comments: [], content: "Lịch kiểm tra giữa kỳ I", createdAtLabel: "08/11", createdAtMs: 1, id: "p-pin", pinned: true, reactions: createReactionSummary(), viewerReaction: null },
  { attachments: [], authorInitials: "TL", authorName: "Thảo Linh", className: "7A", comments: [], content: "Phân biệt danh từ và động từ", createdAtLabel: "hôm nay", createdAtMs: 5, id: "p-van", reactions: createReactionSummary(), subject: "Ngữ văn", viewerReaction: null },
];

const people = [{ id: "u-bao", name: "Gia Bảo", note: "Học sinh · 7A" }, { id: "u-hanh", name: "Cô Hạnh", note: "Giáo viên" }];

function renderView(patch: Partial<Parameters<typeof DiscussionView>[0]> = {}) {
  const props = { copy: viCopy, mentionPeople: people, onAddComment: vi.fn(), onCommentReaction: vi.fn(), onCreatePost: vi.fn(), onPostReaction: vi.fn(), onToggleFollow: vi.fn(), posts: sample, studentClass: "7A", viewerName: "Minh Anh", ...patch };
  render(<DiscussionView {...props} />);
  return props;
}

const cards = () => screen.getAllByRole("article");
const card = (text: string) => cards().find((item) => item.textContent?.includes(text)) as HTMLElement;

beforeEach(() => window.history.replaceState(null, "", "/student"));

describe("DiscussionView", () => {
  it("shows the pinned post first, then the newest, and says who asked each one", () => {
    renderView();
    expect(cards().map((item) => item.id)).toEqual(["student-discussion-post-p-pin", "student-discussion-post-p-van", "student-discussion-post-p-toan"]);
    expect(within(card("Lịch kiểm tra")).getByText("Thầy cô ghim")).toBeTruthy();
    expect(within(card("Lịch kiểm tra")).getByText("Câu hỏi của giáo viên")).toBeTruthy();
    expect(within(card("Phân biệt danh từ")).getByText("Câu hỏi của học sinh")).toBeTruthy();
    expect(within(card("Phân biệt danh từ")).getByText("Chủ đề: Ngữ văn")).toBeTruthy();
    expect(within(card("Ôn tập chương 2")).getByText("Bạn")).toBeTruthy();
  });

  it("filters by subject and by teacher posts", () => {
    renderView();
    fireEvent.click(screen.getAllByRole("button", { name: "Ngữ văn" })[0]);
    expect(cards().map((item) => item.id)).toEqual(["student-discussion-post-p-van"]);
    fireEvent.click(screen.getAllByRole("button", { name: "Tất cả" })[0]);
    fireEvent.click(screen.getAllByRole("button", { name: "Của giáo viên" })[0]);
    expect(cards().map((item) => item.id)).toEqual(["student-discussion-post-p-pin"]);
  });

  it("shows the teacher pick first, the 2nd-level reply and the highlighted @name", () => {
    renderView();
    const thread = within(card("Ôn tập chương 2"));
    fireEvent.click(thread.getByRole("button", { name: "3 bình luận" }));
    expect(thread.getByText("Giáo viên chọn là lời giải hay")).toBeTruthy();
    const teacher = thread.getByText("Đặt t = x + 2 thì t(t - 3) = 0.");
    const gia = thread.getByText("Mình đặt nhân tử chung luôn.");
    expect(teacher.compareDocumentPosition(gia) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(thread.getByText("@Gia Bảo").tagName).toBe("SPAN");
  });

  it("replies under the root comment, tags a person picked after @, likes and follows", () => {
    const props = renderView();
    const thread = within(card("Ôn tập chương 2"));
    fireEvent.click(thread.getByRole("button", { name: "3 bình luận" }));
    fireEvent.click(thread.getAllByRole("button", { name: "Trả lời" })[1]);
    const box = thread.getByPlaceholderText("Trả lời Gia Bảo...");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "Cảm ơn @gia" } });
    fireEvent.mouseDown(screen.getByRole("option", { name: /Gia Bảo/u }));
    fireEvent.click(thread.getByRole("button", { name: "Gửi" }));
    expect(props.onAddComment).toHaveBeenCalledWith("p-toan", "c-gb", "Cảm ơn @Gia Bảo", [], ["u-bao"]);
    fireEvent.click(thread.getByRole("button", { name: "Thích" }));
    expect(props.onPostReaction).toHaveBeenCalledWith("p-toan", "love");
    fireEvent.click(thread.getByRole("button", { name: "Theo dõi" }));
    expect(props.onToggleFollow).toHaveBeenCalledWith("p-toan");
  });

  it("asks a question that tags a teacher", () => {
    const props = renderView();
    fireEvent.click(screen.getAllByRole("button", { name: "Đặt câu hỏi" })[0]);
    fireEvent.change(screen.getByLabelText("Câu hỏi"), { target: { value: "@Cô Hạnh cho em hỏi bài 3" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng câu hỏi" }));
    expect(props.onCreatePost).toHaveBeenCalledWith("@Cô Hạnh cho em hỏi bài 3", [], undefined, ["u-hanh"]);
  });

  it("opens the comments of the post a notification links to", () => {
    window.history.replaceState(null, "", "/student?tab=discussion&post=p-long");
    const many = Array.from({ length: 4 }, (_, index) => comment(`c-${index}`, { content: `Trả lời số ${index}` }));
    renderView({ posts: [{ ...sample[2], comments: many, id: "p-long" }, { ...sample[2], comments: many, content: "Bài khác", id: "p-closed" }] });
    expect(within(card("Phân biệt danh từ")).getByText("Trả lời số 0")).toBeTruthy();
    // a long thread nobody linked to stays closed until asked
    expect(within(card("Bài khác")).queryByText("Trả lời số 0")).toBeNull();
    fireEvent.click(within(card("Bài khác")).getByRole("button", { name: "4 bình luận" }));
    expect(within(card("Bài khác")).getByText("Trả lời số 0")).toBeTruthy();
  });

  it("shows the placeholder for a comment a teacher deleted, without reply or like (BUG-051)", () => {
    renderView({ posts: [{ ...sample[0], comments: [comment("c-del", { content: "", deleted: true })] }] });
    const block = screen.getByText("Giáo viên đã xoá bình luận do vi phạm").closest("article") as HTMLElement;
    expect(within(block).queryByRole("button", { name: "Trả lời" })).toBeNull();
    expect(within(block).queryByRole("button", { name: "Thích bình luận" })).toBeNull();
  });
});
