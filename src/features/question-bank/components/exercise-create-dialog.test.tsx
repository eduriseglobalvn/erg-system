import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { quizEditorLevelQuizzesQueryOptions } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import type { QuestionBankSubject } from "@/features/question-bank/types/question-bank-types";
import { ExerciseCreateDialog } from "./exercise-create-dialog";
import { questionBankCopyFor } from "./question-bank-copy";

const mutateAsync = vi.fn();
vi.mock("@/features/lcms/quiz/quiz-editor/api/quiz-editor-query", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/lcms/quiz/quiz-editor/api/quiz-editor-query")>()),
  useCreateQuizEditorQuizMutation: () => ({ mutateAsync, isPending: false }),
}));

const copy = questionBankCopyFor("vi");
const subjects: QuestionBankSubject[] = [{
  id: "s", label: "IC3 GS6", description: "", companyScopeLabel: "",
  levels: [{ id: "l", label: "Level 1", description: "", categoryIds: ["t1", "t2"] }],
  categories: [
    { id: "t1", label: "Căn bản về công nghệ", levelId: "l" },
    { id: "t2", label: "Phần mềm", levelId: "l" },
  ],
}];

function renderDialog() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
  // Topic t1 already has its exercise; t2 has none.
  queryClient.setQueryData(quizEditorLevelQuizzesQueryOptions({ subjectId: "s", levelId: "l" }).queryKey, [
    { id: "quiz-1", title: "Căn bản về công nghệ", categoryId: "t1", questionCount: 39, status: "published" },
  ]);
  const onCreated = vi.fn();
  render(
    <QueryClientProvider client={queryClient}>
      <ExerciseCreateDialog copy={copy} subjects={subjects} initialSubjectId="s" initialLevelId="l" onClose={vi.fn()} onCreated={onCreated} />
    </QueryClientProvider>,
  );
  return onCreated;
}

function pickTopic(name: RegExp) {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: copy.topicLabel }));
  fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name }));
}

beforeEach(() => mutateAsync.mockReset());

it("opens the exercise a topic already has instead of creating a second one", () => {
  const onCreated = renderDialog();
  pickTopic(/Căn bản về công nghệ/);
  fireEvent.click(screen.getByRole("button", { name: copy.createExercise.openExisting }));
  expect(onCreated).toHaveBeenCalledWith("quiz-1");
  expect(mutateAsync).not.toHaveBeenCalled();
});

it("creates the topic's exercise, named after the topic, then opens it", async () => {
  mutateAsync.mockResolvedValue({ quizId: "quiz-2" });
  const onCreated = renderDialog();
  pickTopic(/Phần mềm/);
  fireEvent.click(screen.getByRole("button", { name: copy.offCurriculum.confirm }));
  await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith("quiz-2"));
  expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ title: "Phần mềm", subjectId: "s", levelId: "l", categoryId: "t2", kind: "train" }));
});

it("creates a standalone exercise outside the curriculum", async () => {
  mutateAsync.mockResolvedValue({ quizId: "quiz-3" });
  const onCreated = renderDialog();
  fireEvent.click(screen.getByRole("button", { name: copy.createExercise.place.offCurriculum }));
  fireEvent.change(screen.getByLabelText(copy.offCurriculum.titleLabel), { target: { value: "Ôn thi IC3" } });
  fireEvent.click(screen.getByRole("button", { name: copy.offCurriculum.confirm }));
  await vi.waitFor(() => expect(onCreated).toHaveBeenCalledWith("quiz-3"));
  expect(mutateAsync).toHaveBeenCalledWith(expect.objectContaining({ title: "Ôn thi IC3", offCurriculum: true }));
});
