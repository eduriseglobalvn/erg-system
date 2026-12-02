import type { QueryClient } from "@tanstack/react-query";

import { loadQuizEditorDraft, saveQuizEditorDraft } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-api";
import { quizEditorQueryKeys } from "@/features/lcms/quiz/quiz-editor/api/quiz-editor-query";
import { createClientIdempotencyKey } from "@/features/lcms/quiz/quiz-editor/components/quiz-editor-workspace-utils";
import type { QuestionListRow } from "@/features/lcms/quiz/quiz-editor/components/quiz-list/question-table-row";
import { questionBankQueryKeys } from "@/features/question-bank/api/question-bank-query";

/** Drops the slides from a quiz that is not the open one: load its draft, filter, save (as "Chuyển sang…" does). */
async function deleteFromQuiz(queryClient: QueryClient, quizId: string, slideIds: ReadonlySet<string>) {
  const doc = await loadQuizEditorDraft(quizId);
  await saveQuizEditorDraft({
    quizId: doc.quizId,
    docVersion: doc.docVersion,
    settings: doc.settings,
    playerTemplate: doc.playerTemplate,
    tree: doc.tree.map((group) => ({ ...group, slides: group.slides.filter((slide) => !slideIds.has(slide.id)) })),
    idempotencyKey: createClientIdempotencyKey("quiz-editor-delete"),
  });
  // The topic rail counts from this draft query.
  void queryClient.invalidateQueries({ queryKey: quizEditorQueryKeys.draft(quizId) });
}

/**
 * "Xoá" on the list. Rows of the open quiz go through `removeSlides` (autosave saves them); in "Tất cả" a row of another
 * topic is removed from that topic's own quiz. Resolves to how many quizzes could not be saved.
 */
export async function deleteListQuestions(
  queryClient: QueryClient,
  rows: readonly QuestionListRow[],
  removeSlides: (slideIds: readonly string[]) => void,
) {
  const byQuiz = new Map<string, Set<string>>();
  for (const row of rows) {
    const quizId = row.groupId ? null : row.topic?.quizId;
    if (quizId) byQuiz.set(quizId, (byQuiz.get(quizId) ?? new Set()).add(row.slide.id));
  }
  const open = rows.filter((row) => row.groupId).map((row) => row.slide.id);
  if (open.length) removeSlides(open);
  if (!byQuiz.size) return 0;
  const results = await Promise.allSettled([...byQuiz].map(([quizId, ids]) => deleteFromQuiz(queryClient, quizId, ids)));
  void queryClient.invalidateQueries({ queryKey: quizEditorQueryKeys.workspaceRoot() });
  void queryClient.invalidateQueries({ queryKey: questionBankQueryKeys.root() });
  return results.filter((result) => result.status === "rejected").length;
}
