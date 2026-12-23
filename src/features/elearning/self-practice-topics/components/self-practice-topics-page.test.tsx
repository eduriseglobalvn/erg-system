import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import type { SelfPracticeTopic } from "@/features/elearning/self-practice-topics/api/self-practice-topics-api";
import { AdminSelfPracticeTopicsRoute } from "./self-practice-topics-page";

const topic = (topicId: string, questionCount: number, visible: boolean): SelfPracticeTopic => ({
  levelId: "l1", levelName: "Level 1", partCount: questionCount ? 1 : 0, questionCount, subjectId: "s", subjectName: "IC3 GS6", topicId, topicName: topicId, visible,
});
const setVisible = vi.fn().mockResolvedValue(1);
vi.mock("@/features/elearning/self-practice-topics/api/self-practice-topics-api", () => ({
  selfPracticeTopicKeys: { all: ["self-practice-topics"] },
  loadSelfPracticeTopics: () => Promise.resolve([topic("Phần mềm", 34, true), topic("Căn bản về công nghệ", 0, false)]),
  setSelfPracticeTopicsVisible: (...args: unknown[]) => setVisible(...args),
}));

it("folds modules, marks a partly-on parent, and says when a topic has nothing to practise", async () => {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <AdminSelfPracticeTopicsRoute />
    </QueryClientProvider>,
  );
  // Folded: only the subject and module rows, both partly on (1 of 2 topics).
  expect(await screen.findByText("Level 1")).toBeInTheDocument();
  expect(screen.queryByText("Phần mềm")).toBeNull();
  expect(screen.getAllByText("Một phần")).toHaveLength(2);

  fireEvent.click(screen.getByRole("button", { name: "Mở Level 1" }));
  expect(screen.getByText("Phần mềm")).toBeInTheDocument();
  expect(screen.getByText("Chưa có câu để ôn: học sinh chưa ôn được chủ đề này")).toBeInTheDocument();

  // A partly-on parent switch turns every topic on.
  fireEvent.click(screen.getByRole("switch", { name: "Hiện Level 1 trong Tự ôn" }));
  await vi.waitFor(() => expect(setVisible).toHaveBeenCalledWith(["Phần mềm", "Căn bản về công nghệ"], true));

  // Searching shows the matches without unfolding by hand.
  fireEvent.change(screen.getByLabelText("Tìm chủ đề"), { target: { value: "căn bản" } });
  expect(screen.queryByText("Phần mềm")).toBeNull();
  expect(screen.getByText("Căn bản về công nghệ")).toBeInTheDocument();
});
