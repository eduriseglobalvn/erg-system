import { foldSearchText } from "@/domain/formatters/search-text";
import type { BankQuestion, BankSubject } from "./types";

export interface QuestionFilterState {
  selectedLevel: string;
  selectedTopic: string;
  selectedDifficulty: string;
  questionSearch: string;
}

export function filterBankQuestions(
  allQuestions: BankQuestion[],
  currentSubject: BankSubject | undefined,
  { selectedLevel, selectedTopic, selectedDifficulty, questionSearch }: QuestionFilterState,
): BankQuestion[] {
  if (!currentSubject) return [];
  return allQuestions.filter((q) => {
    const matchSubject =
      q.subjectId === currentSubject.id || q.subjectLabel === currentSubject.label;
    const matchLevel =
      selectedLevel === "all" ||
      q.levelId === selectedLevel ||
      q.levelLabel === selectedLevel;
    const matchTopic =
      selectedTopic === "all" ||
      q.categoryId === selectedTopic ||
      q.categoryLabel === selectedTopic;
    const matchDifficulty =
      selectedDifficulty === "all" || q.difficulty === selectedDifficulty;
    const matchSearch =
      !questionSearch.trim() ||
      foldSearchText(q.stem).includes(foldSearchText(questionSearch)) ||
      foldSearchText(q.categoryLabel).includes(foldSearchText(questionSearch)) ||
      foldSearchText(q.levelLabel).includes(foldSearchText(questionSearch)) ||
      q.tags?.some((t) => foldSearchText(t).includes(foldSearchText(questionSearch)));

    return matchSubject && matchLevel && matchTopic && matchDifficulty && matchSearch;
  });
}
