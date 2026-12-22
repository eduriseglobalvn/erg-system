import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { renderWithQuery } from "@/test/fixtures/student-tier-fixtures";
import { TeacherDiscussionModerationRoute } from "./discussion-moderation-page";

const router = vi.hoisted(() => ({ navigate: vi.fn(), searchStr: "" }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<object>()),
  useLocation: () => ({ pathname: "/teacher/discussion", searchStr: router.searchStr }),
  useNavigate: () => router.navigate,
}));
const api = vi.hoisted(() => ({ answerQuestionThread: vi.fn(), loadTeacherQuestionThread: vi.fn(), loadTeacherQuestionThreads: vi.fn() }));
vi.mock("@/features/elearning/discussion-moderation/api/teacher-question-threads-api", async (original) => ({ ...(await original<object>()), ...api }));

const row = { assignmentTitle: "Unit 4", className: "Lớp 7A", id: "th1", lastMessageAt: "2026-12-17T03:00:00Z", lastMessagePreview: "Em không hiểu câu này ạ", questionIndex: 2, status: "OPEN", studentName: "Minh Anh" };

beforeEach(() => {
  vi.clearAllMocks();
  api.answerQuestionThread.mockResolvedValue({});
  api.loadTeacherQuestionThreads.mockResolvedValue([row]);
  api.loadTeacherQuestionThread.mockResolvedValue({
    ...row, correctAnswerText: "x = 4", questionPrompt: "2x + 5 = 13", studentAnswerText: "x = 9",
    messages: [{ body: "Em không hiểu câu này ạ", createdAt: "2026-12-17T03:00:00Z", id: "m1", senderName: "Minh Anh", senderRole: "STUDENT" }],
  });
});

it("lists the private questions and opens one in the URL", async () => {
  router.searchStr = "?view=questions";
  renderWithQuery(<TeacherDiscussionModerationRoute />);
  fireEvent.click(await screen.findByRole("button", { name: /Minh Anh.*Chưa trả lời/ }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/teacher/discussion?view=questions&thread=th1" });
});

it("opens the question of a notice link, and keeps the draft until the answer is sent", async () => {
  router.searchStr = "?view=questions&thread=th1";
  renderWithQuery(<TeacherDiscussionModerationRoute />);
  expect(await screen.findByText("Đáp án: x = 4")).toBeTruthy();
  expect(api.loadTeacherQuestionThread).toHaveBeenCalledWith("th1", expect.anything());
  const field = screen.getByRole("textbox", { name: "Câu trả lời" });
  fireEvent.change(field, { target: { value: " Em chuyển vế nhé " } });
  api.answerQuestionThread.mockRejectedValueOnce(new Error("mất mạng"));
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(api.answerQuestionThread).toHaveBeenCalledWith("th1", "Em chuyển vế nhé"));
  await waitFor(() => expect(screen.getByRole("button", { name: "Gửi" })).toBeEnabled());
  expect(field).toHaveValue(" Em chuyển vế nhé ");
  expect(screen.getByRole("alert")).toHaveTextContent("Chưa gửi được câu trả lời");
  fireEvent.click(screen.getByRole("button", { name: "Gửi" }));
  await waitFor(() => expect(field).toHaveValue(""));
  expect(api.loadTeacherQuestionThread).toHaveBeenCalledTimes(2);
});

it("switches tabs through the URL and drops the opened question", async () => {
  router.searchStr = "?view=questions&thread=th1";
  renderWithQuery(<TeacherDiscussionModerationRoute />);
  fireEvent.click(await screen.findByRole("tab", { name: "Hỏi hệ thống" }));
  expect(router.navigate).toHaveBeenCalledWith({ href: "/teacher/discussion?view=support" });
});
