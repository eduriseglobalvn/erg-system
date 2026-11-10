import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { createQuizFromBankQuestions, type CreateQuizFromBankOptions } from "@/features/lcms/create-quiz-from-bank";
import { createClientIdempotencyKey } from "@/features/lcms/admin-portal-shell-helpers";
import {
  useCreateQuizEditorQuizMutation,
  usePublishQuizEditorDraftMutation,
  useSaveQuizEditorDraftMutation,
} from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import { QuestionBankWorkspace } from "@/features/question-bank/components/question-bank-workspace";
import type { QuestionBankQuestion } from "@/features/question-bank/types/question-bank-types";
import type { DashboardLeaf } from "@/layouts/dashboard/types/dashboard-types";
import { hasApiBase } from "@/lib/api-client";
import { teacherPath } from "@/platform/workspaces/workspace-paths";

export const TEACHER_QUESTION_BANK_PATH = teacherPath("/homework/question-bank");
export const TEACHER_QUIZ_BANK_PATH = teacherPath("/homework/quiz-bank");

const LEAVES: Record<"questions" | "quizzes", DashboardLeaf> = {
  questions: { id: "teacher-question-bank", title: "Ngân hàng câu hỏi", breadcrumb: [], description: "", variant: "question-bank" },
  quizzes: { id: "teacher-quiz-bank", title: "Bài tập của tôi", breadcrumb: [], description: "", variant: "quiz-bank" },
};

/**
 * The admin question bank, reused for teachers: they read the questions, build a quiz from them and publish it
 * straight away so they can assign it. It stays theirs until they propose it and an admin approves it.
 */
function TeacherQuestionBankPage({ view }: { view: "questions" | "quizzes" }) {
  const navigate = useNavigate();
  const createQuiz = useCreateQuizEditorQuizMutation();
  const saveDraft = useSaveQuizEditorDraftMutation();
  const publish = usePublishQuizEditorDraftMutation();

  const onCreateQuiz = (questions: QuestionBankQuestion[], options?: CreateQuizFromBankOptions) =>
    void createQuizFromBankQuestions(questions, {
      createIdempotencyKey: createClientIdempotencyKey,
      createQuiz: createQuiz.mutateAsync,
      hasApiBase,
      navigate: (path) => void navigate({ href: path }),
      saveDraft: saveDraft.mutateAsync,
      setPendingQuestionImports: () => undefined,
      toastError: toast.error,
      toastSuccess: toast.success,
      finish: async (quizId, docVersion) => {
        await publish
          .mutateAsync({ quizId, docVersion, idempotencyKey: `teacher-quiz-publish:${quizId}:${docVersion}` })
          .then(() => toast.success("Đã tạo bài. Bài chỉ bạn thấy và giao được; đề xuất lên hệ thống nếu muốn dùng chung."))
          .catch((error: unknown) => toast.error("Đã lưu bài nhưng chưa xuất bản được.", { description: error instanceof Error ? error.message : undefined }));
        void navigate({ href: TEACHER_QUIZ_BANK_PATH });
      },
    }, options);

  return (
    <QuestionBankWorkspace
      activeLeaf={LEAVES[view]}
      contentScope={{ type: "global" }}
      mode="teacher"
      onCreateQuiz={onCreateQuiz}
      questionsPath={TEACHER_QUESTION_BANK_PATH}
    />
  );
}

export const TeacherQuestionBankRoute = () => <TeacherQuestionBankPage view="questions" />;
export const TeacherQuizBankRoute = () => <TeacherQuestionBankPage view="quizzes" />;
