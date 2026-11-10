import { useMemo, useState } from "react";

import { useQuestionBankWorkspaceQuery } from "@/features/question-bank/api/question-bank-query";
import type { QuizBankItem } from "@/features/question-bank/types/question-bank-types";
import {
  allExerciseFilter,
  exercises,
  filterExercises,
  summarizeExercises,
  type Exercise,
  type ExerciseSource,
  type ExerciseStatus,
} from "./exercise-bank-model";

function quizToExercise(quiz: QuizBankItem): Exercise {
  return {
    id: quiz.id,
    title: quiz.title,
    subject: quiz.subjectLabel || quiz.subjectId,
    level: quiz.levelLabel || quiz.levelId,
    classTargets: ["Lớp phụ trách"],
    type: quiz.kind === "test" ? "exam" : "quiz",
    difficulty: "easy",
    status: quiz.status === "ready" ? "published" : quiz.status === "draft" ? "draft" : "archived",
    questionCount: quiz.questionCount || quiz.questionIds?.length || 10,
    durationMinutes: Math.max(15, Math.round((quiz.questionCount || quiz.questionIds?.length || 10) * 2)),
    updatedAt: quiz.updatedAt ? quiz.updatedAt.split("T")[0]! : "2026-06-01",
    assignedCount: 0,
    tags: [quiz.subjectLabel, quiz.levelLabel, ...(quiz.topicLabels || [])].filter(Boolean),
    source: quiz.ownedByMe ? "teacher" : "system",
    authorName: quiz.ownedByMe ? "Bạn" : quiz.ownerLabel || "Hệ thống ERG",
    questionIds: quiz.questionIds,
  };
}

export function useExerciseBankController() {
  const { data: qbData } = useQuestionBankWorkspaceQuery();

  // Server quizzes only: a teacher builds new ones in the question bank (it used to keep browser-only copies here).
  const items = useMemo(() => {
    if (qbData?.quizzes && qbData.quizzes.length > 0) {
      return qbData.quizzes.map(quizToExercise);
    }
    return exercises;
  }, [qbData?.quizzes]);

  const [selectedExerciseId, setSelectedExerciseId] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [subjectFilter, setSubjectFilter] = useState(allExerciseFilter);
  const [levelFilter, setLevelFilter] = useState(allExerciseFilter);
  const [difficultyFilter, setDifficultyFilter] = useState(allExerciseFilter);
  const [typeFilter, setTypeFilter] = useState(allExerciseFilter);
  const [statusFilter, setStatusFilter] = useState<ExerciseStatus | typeof allExerciseFilter>("published");
  const [sourceFilter, setSourceFilter] = useState<"all" | ExerciseSource>("all");
  const [portableCatalogOpen, setPortableCatalogOpen] = useState(false);
  const [quickAssignTitle, setQuickAssignTitle] = useState("");

  const filteredExercises = useMemo(
    () =>
      filterExercises(
        {
          searchTerm,
          subject: subjectFilter,
          level: levelFilter,
          difficulty: difficultyFilter,
          type: typeFilter,
          status: statusFilter,
          source: sourceFilter,
        },
        items
      ),
    [difficultyFilter, items, levelFilter, searchTerm, sourceFilter, statusFilter, subjectFilter, typeFilter]
  );

  const selectedExercise = useMemo(
    () => items.find((exercise) => exercise.id === selectedExerciseId) || filteredExercises[0] || items[0],
    [filteredExercises, items, selectedExerciseId]
  );
  const quickAssignExercise = items.find((exercise) => exercise.title === quickAssignTitle);
  const totals = useMemo(() => summarizeExercises(filteredExercises, items), [filteredExercises, items]);

  function clearFilters() {
    setSearchTerm("");
    setSubjectFilter(allExerciseFilter);
    setLevelFilter(allExerciseFilter);
    setDifficultyFilter(allExerciseFilter);
    setTypeFilter(allExerciseFilter);
    setStatusFilter(allExerciseFilter);
    setSourceFilter("all");
  }


  return {
    clearFilters,
    difficultyFilter,
    filteredExercises,
    levelFilter,
    portableCatalogOpen,
    quickAssignExercise,
    searchTerm,
    selectedExercise,
    selectedExerciseId,
    setDifficultyFilter,
    setLevelFilter,
    setPortableCatalogOpen,
    setQuickAssignTitle,
    setSearchTerm,
    setSelectedExerciseId,
    setSourceFilter,
    setStatusFilter,
    setSubjectFilter,
    setTypeFilter,
    sourceFilter,
    statusFilter,
    subjectFilter,
    totals,
    typeFilter,
  };
}

export type ExerciseBankController = ReturnType<typeof useExerciseBankController>;
