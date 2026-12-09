import type { QuestionType } from "@/features/lcms/quiz/quiz-editor/types/quiz-editor-types";
import type { Question } from "@/domain/quiz/types";
import type { ContentScope } from "@/types/scope-types";

export type QuestionBankSubjectId = string;

export type QuestionBankDifficulty = "core" | "stretch" | "challenge";

export type QuestionBankStatus = "ready" | "reviewing" | "pilot";

export type QuizBankKind = "train" | "test";

export type QuizBankStatus = "ready" | "draft" | "reviewing";

export type QuestionBankChoice = {
  id: string;
  label: string;
  correct: boolean;
};

export type QuestionBankCategory = {
  id: string;
  label: string;
  levelId: string;
  /** Số câu hỏi đang dùng của chủ đề (không tính đã lưu trữ); API cũ không trả thì để trống. */
  questionCount?: number;
};

export type QuestionBankLevel = {
  id: string;
  label: string;
  description: string;
  categoryIds: string[];
};

export type QuestionBankSubject = {
  id: QuestionBankSubjectId;
  label: string;
  description: string;
  companyScopeLabel: string;
  levels: QuestionBankLevel[];
  categories: QuestionBankCategory[];
};

export type QuestionBankQuestion = {
  id: string;
  scope: ContentScope;
  subjectId: QuestionBankSubjectId;
  subjectLabel: string;
  levelId: string;
  levelLabel: string;
  categoryId: string;
  categoryLabel: string;
  gradeLabel: string;
  type: QuestionType;
  difficulty: QuestionBankDifficulty;
  status: QuestionBankStatus;
  stem: string;
  objective: string;
  tags: string[];
  masteryRate: number;
  usageCount: number;
  schoolsUsing: number;
  lastUsedAt: string;
  recommendedCluster: string;
  rationale?: string;
  /** The question exactly as the quiz editor authored it; every kind carries its own fields here. */
  runtimeQuestion?: Question;
  /** The row's own topic as stored; null when it has none (categoryId then falls back to the subject's first topic). */
  topicId?: string | null;
  /** Mirrored by the quiz editor on publish; false for a question made in the bank itself. */
  fromQuizEditor?: boolean;
  /** The quiz and slide a row the quiz editor mirrored comes from. */
  sourceQuizId?: string;
  sourceSlideId?: string;
  answer?: string;
  choices?: QuestionBankChoice[];
  settings?: Record<string, unknown>;
};

export type QuizBankItem = {
  id: string;
  scope: ContentScope;
  title: string;
  kind: QuizBankKind;
  status: QuizBankStatus;
  subjectId: QuestionBankSubjectId;
  subjectLabel: string;
  levelId: string;
  levelLabel: string;
  categoryId?: string;
  topicLabels: string[];
  questionIds: string[];
  questionCount: number;
  durationLabel: string;
  scopeLabel: string;
  sourceMode: "manual" | "auto-random";
  ownerLabel: string;
  /** The account that owns a teacher's quiz; empty for system quizzes. */
  ownerUserId?: string;
  /** True while the owning teacher shares the quiz with the tenant's other teachers. */
  shared?: boolean;
  /** "Bài tập ngoài KCT": an admin package outside the curriculum; subject and level here are only the mapper's fallback. */
  offCurriculum?: boolean;
  /** Optional group of an off-curriculum package, such as "IC3". */
  collectionLabel?: string;
  updatedAt: string;
};
