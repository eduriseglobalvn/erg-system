import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { LmsTeacherShellContext } from "@/features/lms/components/lms-teacher-shell-context";
import type { LmsTeacherShellController } from "@/features/lms/components/use-lms-teacher-shell-controller";
import { DiscussionModerationPage, TeacherDiscussionModerationRoute } from "./discussion-moderation-page";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useLocation: () => ({ pathname: "/teacher/discussion", searchStr: "?view=support" }),
  useNavigate: () => vi.fn(),
}));
const chat = vi.hoisted(() => ({ loadContacts: vi.fn(), loadConversations: vi.fn() }));
vi.mock("@/features/elearning/chat/api/chat-api", async (original) => ({ ...(await original<object>()), ...chat }));

const api = vi.hoisted(() => ({ classes: vi.fn(), create: vi.fn(), feed: vi.fn(), react: vi.fn(), reply: vi.fn() }));
vi.mock("@/features/elearning/discussion-moderation/api/discussion-moderation-api", async (original) => ({
  ...(await original<object>()),
  createDiscussionAsTeacher: api.create,
  loadModerationClasses: api.classes,
  loadModerationFeed: api.feed,
  replyDiscussionAsTeacher: api.reply,
  setDiscussionReactionAsTeacher: api.react,
}));

beforeEach(() => {
  api.classes.mockResolvedValue([{ id: "a1", name: "Lớp 6A5" }, { id: "b1", name: "Lớp 7A1" }]);
  api.feed.mockResolvedValue({ items: [] });
  api.reply.mockResolvedValue({});
  api.create.mockResolvedValue({ id: "new" });
  chat.loadContacts.mockResolvedValue([
    { academicClassId: "a1", classLabel: "6A5", displayName: "Gia Bảo", role: "STUDENT", userId: "u-bao" },
    { academicClassId: "b1", classLabel: "7A1", displayName: "Gia Bảo Khác Lớp", role: "STUDENT", userId: "u-other" },
  ]);
  window.history.replaceState(null, "", "/teacher/discussion");
});

describe("DiscussionModerationPage class scope (BUG-UI-004)", () => {
  it("opens on the class picked in the teacher top bar", async () => {
    const shell = { selectedClass: { id: "b1" }, selectedClassOptions: [] } as unknown as LmsTeacherShellController;
    renderWithQuery(<LmsTeacherShellContext.Provider value={shell}><DiscussionModerationPage portal="lms" /></LmsTeacherShellContext.Provider>);
    expect(await screen.findByText("Lớp 7A1")).toBeTruthy();
    expect(api.feed).toHaveBeenCalledWith("lms", "b1", expect.anything());
    expect(api.feed).not.toHaveBeenCalledWith("lms", "a1", expect.anything());
  });

  it("lists only the classes of the teacher top bar (BUG-075)", async () => {
    const shell = { selectedClass: { id: "b1" }, selectedClassOptions: [{ id: "b1" }] } as unknown as LmsTeacherShellController;
    renderWithQuery(<LmsTeacherShellContext.Provider value={shell}><DiscussionModerationPage portal="lms" /></LmsTeacherShellContext.Provider>);
    fireEvent.mouseDown(await screen.findByRole("combobox"));
    expect(await screen.findByRole("option", { name: "Lớp 7A1" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Lớp 6A5" })).toBeNull();
  });

  it("falls back to the first class without a shell (admin)", async () => {
    renderWithQuery(<DiscussionModerationPage portal="lcms" />);
    expect(await screen.findByText("Lớp 6A5")).toBeTruthy();
    expect(api.feed).toHaveBeenCalledWith("lcms", "a1", expect.anything());
  });
});

it("lists the teacher's own bug reports under «Hỏi hệ thống»", async () => {
  window.history.replaceState(null, "", "/teacher/discussion");
  chat.loadConversations.mockResolvedValue([]);
  renderWithQuery(<TeacherDiscussionModerationRoute />);
  expect(await screen.findByText("Chưa có báo lỗi")).toBeTruthy();
  expect(chat.loadConversations).toHaveBeenCalledWith("lms", { kind: "SUPPORT" }, expect.anything());
  expect(screen.getByRole("button", { name: "Báo lỗi cho IT" })).toBeTruthy();
});

const comment = (id: string, extra: object = {}) => ({
  authorInitials: "HV", authorName: "Học viên", content: `Nội dung ${id}`, createdAt: null, deleted: false,
  authorIsTeacher: false, hasMoreReplies: false, hidden: false, id, reactions: [], replies: [], replyCount: 0, viewerReaction: null, ...extra,
});

describe("DiscussionModerationPage threads, replies and deleted comments (BUG-051, BUG-075, BUG-076)", () => {
  beforeEach(() => {
    api.feed.mockResolvedValue({ items: [{
      authorInitials: "HV", authorIsTeacher: false, authorName: "Học viên", commentCount: 3, comments: [
        comment("c1", { replies: [comment("c1-r1", { authorIsTeacher: true, authorName: "Cô Hạnh" })] }),
        comment("c2", { content: null, deleted: true }),
      ], content: "Câu hỏi\nchi tiết", createdAt: null, hasMoreComments: false, hidden: false, id: "p1", latestActivityAt: null, reactions: [{ count: 2, reaction: "love" }], title: null, viewerReaction: null,
    }] });
  });

  async function openThread() {
    renderWithQuery(<DiscussionModerationPage portal="lms" />);
    expect(await screen.findByText("3 trả lời")).toBeTruthy();
    // the list is compact: comments stay hidden until the thread is opened
    expect(screen.queryByText("Nội dung c1")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Câu hỏi/ }));
  }

  it("shows the placeholder in place of a deleted comment, without its menu or reply box", async () => {
    await openThread();
    expect(await screen.findByText("Giáo viên đã xoá bình luận do vi phạm")).toBeTruthy();
    // post + c1 + c1-r1 have menus; the deleted c2 has none
    expect(screen.getAllByRole("button", { name: /Tuỳ chọn/ })).toHaveLength(3);
    // c1 and its reply c1-r1 can be answered; the deleted c2 cannot
    expect(screen.getAllByRole("button", { name: "Trả lời" })).toHaveLength(2);
    expect(screen.getByText("Giáo viên")).toBeTruthy();
  });

  it("sends a teacher reply under the student comment", async () => {
    await openThread();
    // the comment's own actions sit right under it, before its replies
    const replyButtons = await screen.findAllByRole("button", { name: "Trả lời" });
    fireEvent.click(replyButtons[0]);
    fireEvent.change(screen.getByLabelText("Câu trả lời của giáo viên"), { target: { value: "  Em xem lại bước 2 nhé " } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith("lms", "p1", "c1", "Em xem lại bước 2 nhé", []));
  });

  it("keeps one answer box, and what is typed, when another comment is picked or the feed reloads", async () => {
    await openThread();
    const replyButtons = await screen.findAllByRole("button", { name: "Trả lời" });
    fireEvent.click(replyButtons[0]);
    fireEvent.change(screen.getByLabelText("Câu trả lời của giáo viên"), { target: { value: "Đang viết dở" } });
    fireEvent.click(replyButtons[1]);
    expect(screen.getAllByLabelText("Câu trả lời của giáo viên")).toHaveLength(1);
    // posting a question reloads the feed, which rebuilds the open thread
    fireEvent.click(screen.getByRole("button", { name: "Tạo câu hỏi" }));
    fireEvent.change(screen.getByLabelText("Tiêu đề"), { target: { value: "A" } });
    fireEvent.change(screen.getByLabelText("Nội dung"), { target: { value: "B" } });
    const loads = api.feed.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Đăng câu hỏi" }));
    await waitFor(() => expect(api.feed.mock.calls.length).toBeGreaterThan(loads));
    await waitFor(() => expect(screen.getByLabelText("Câu trả lời của giáo viên")).toHaveValue("Đang viết dở"));
    fireEvent.click(screen.getByLabelText("Câu trả lời của giáo viên"));
    fireEvent.click(screen.getByRole("button", { name: "Gửi", hidden: true }));
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith("lms", "p1", "c1-r1", "Đang viết dở", []));
    await waitFor(() => expect(screen.queryByLabelText("Câu trả lời của giáo viên")).toBeNull());
  });

  it("answers the question itself without a parent comment", async () => {
    await openThread();
    fireEvent.click(await screen.findByRole("button", { name: "Trả lời câu hỏi" }));
    fireEvent.change(screen.getByLabelText("Câu trả lời của giáo viên"), { target: { value: "Cô giải thích nhé" } });
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith("lms", "p1", undefined, "Cô giải thích nhé", []));
  });

  it("lets the teacher heart the question and its comments from the phone layout", async () => {
    api.react.mockResolvedValue({ reactions: [{ count: 3, reaction: "love" }], targetId: "p1", targetType: "POST", viewerReaction: "love" });
    await openThread();
    // post + c1 + c1-r1; the deleted c2 has no heart
    const hearts = await screen.findAllByRole("button", { name: "Thích" });
    expect(hearts).toHaveLength(3);
    fireEvent.click(hearts[0]);
    await waitFor(() => expect(api.react).toHaveBeenCalledWith("lms", "POST", "p1"));
    expect(await screen.findByRole("button", { name: "Bỏ thích" })).toHaveTextContent("3");
  });

  it("lets the teacher open a question for the class", async () => {
    renderWithQuery(<DiscussionModerationPage portal="lms" />);
    fireEvent.click(await screen.findByRole("button", { name: "Tạo câu hỏi" }));
    fireEvent.change(screen.getByLabelText("Tiêu đề"), { target: { value: "Ôn tập chương 2" } });
    fireEvent.change(screen.getByLabelText("Nội dung"), { target: { value: "Các em hỏi ở đây nhé" } });
    fireEvent.click(screen.getByRole("button", { name: "Đăng câu hỏi" }));
    await waitFor(() => expect(api.create).toHaveBeenCalledWith("lms", "a1", "Ôn tập chương 2", "Các em hỏi ở đây nhé", []));
  });

  it("opens the thread a mention notice links to, and sends who the teacher tagged with @", async () => {
    window.history.replaceState(null, "", "/teacher/discussion?classId=a1&post=p1");
    renderWithQuery(<DiscussionModerationPage portal="lms" />);
    // the thread is open without a click, and says who asked
    expect(await screen.findByText("Nội dung c1")).toBeTruthy();
    expect(screen.getByText("Câu hỏi của học sinh")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Trả lời câu hỏi" }));
    const box = screen.getByLabelText("Câu trả lời của giáo viên");
    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "Em xem nhé @Gia" } });
    // only the student of the open class is suggested
    const options = await screen.findAllByRole("option");
    expect(options).toHaveLength(1);
    fireEvent.mouseDown(options[0]);
    fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
    await waitFor(() => expect(api.reply).toHaveBeenCalledWith("lms", "p1", undefined, "Em xem nhé @Gia Bảo", ["u-bao"]));
  });
});
