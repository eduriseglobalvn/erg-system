import type { useQuestionBankWorkspaceQuery } from "@/features/question-bank/api/question-bank-query";

type QuestionBankQuizzes = NonNullable<ReturnType<typeof useQuestionBankWorkspaceQuery>["data"]>["quizzes"];

/** Admin packages outside the curriculum (IC3...): one section for every teacher, grouped by their label, last in the list. */
export const OFF_CURRICULUM_SUBJECT_ID = "off-kct";
const OFF_CURRICULUM_LABEL = "Bài tập ngoài KCT";

export function buildAvailableSubjects(allQuizzes: QuestionBankQuizzes | undefined) {
  // Only a published quiz has a version to assign; drafts are refused by the server.
  const qbQuizzes = allQuizzes?.filter((quiz) => quiz.status === "ready");
  if (qbQuizzes && qbQuizzes.length > 0) {
    const bySubject = new Map<string, typeof qbQuizzes>();
    for (const q of qbQuizzes) {
      // The mapper gives an off-curriculum package a fallback subject; the flag wins over it.
      const sub = q.offCurriculum ? OFF_CURRICULUM_LABEL : q.subjectLabel || "Bài tập chung";
      if (!bySubject.has(sub)) bySubject.set(sub, []);
      bySubject.get(sub)!.push(q);
    }
    const offCurriculum = bySubject.get(OFF_CURRICULUM_LABEL);
    if (offCurriculum) {
      bySubject.delete(OFF_CURRICULUM_LABEL);
      bySubject.set(OFF_CURRICULUM_LABEL, offCurriculum);
    }
    return Array.from(bySubject.entries()).map(([subLabel, quizzes]) => {
      const isOffCurriculum = subLabel === OFF_CURRICULUM_LABEL && Boolean(quizzes[0]?.offCurriculum);
      const subId = isOffCurriculum ? OFF_CURRICULUM_SUBJECT_ID : quizzes[0]?.subjectId || `sub-${subLabel}`;
      const byLevel = new Map<string, typeof quizzes>();
      for (const q of quizzes) {
        const lvl = isOffCurriculum ? q.collectionLabel || "Khác" : q.levelLabel || "Cơ bản";
        if (!byLevel.has(lvl)) byLevel.set(lvl, []);
        byLevel.get(lvl)!.push(q);
      }
      return {
        id: subId,
        label: subLabel,
        // Level 1, 2, 3 in order: the map kept whatever order the quizzes arrived in ("Level 3" came first).
        levels: Array.from(byLevel.entries()).sort(([a], [b]) => a.localeCompare(b, "vi", { numeric: true })).map(([lvlLabel, lvlQuizzes]) => {
          // Off-curriculum levels are labels, not curriculum ids: a class's level never auto-selects them.
          const lvlId = isOffCurriculum ? `${OFF_CURRICULUM_SUBJECT_ID}:${lvlLabel}` : lvlQuizzes[0]?.levelId || `lvl-${lvlLabel}`;
          const byTopic = new Map<string, typeof lvlQuizzes>();
          for (const q of lvlQuizzes) {
            const top = isOffCurriculum ? lvlLabel : (q.topicLabels && q.topicLabels[0]) || "Chủ đề học tập";
            if (!byTopic.has(top)) byTopic.set(top, []);
            byTopic.get(top)!.push(q);
          }
          return {
            id: lvlId,
            label: lvlLabel,
            description: `${lvlQuizzes.length} bài tập`,
            topics: Array.from(byTopic.entries()).map(([topLabel, topQuizzes], topIdx) => ({
              id: `${lvlId}-topic-${topIdx}`,
              label: topLabel,
              items: topQuizzes.map((q) => ({
                id: q.id,
                title: q.title,
                activityLabel: q.scopeLabel || "Bài luyện tập",
                subjectLabel: subLabel,
                targetLevel: lvlLabel,
                activeClasses: 1,
                completionRate: 0,
                submittedCount: 0,
                inProgressCount: 0,
                needsReviewCount: 0,
                dueLabel: "Theo lịch giáo viên",
                durationLabel: q.durationLabel || "30 phút",
                kind: q.kind === "test" ? ("test" as const) : ("train" as const),
                levelId: lvlId,
                levelLabel: lvlLabel,
                programLabel: subLabel,
                questionCount: q.questionCount || q.questionIds?.length || 0,
                subjectId: subId,
                topicId: `${lvlId}-topic-${topIdx}`,
                topicLabel: topLabel,
              })),
            })),
          };
        }),
      };
    });
  }
  return [];
}
