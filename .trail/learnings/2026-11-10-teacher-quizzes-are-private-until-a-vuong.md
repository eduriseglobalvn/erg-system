---
title: Teacher quizzes are private until a curator approves them; sharing is separate from the publish lifecycle
author: Vuong
date: 2026-11-10
branch: fix/question-bank-assign-flow
cost: { minutes: 28, tokens: 376096 }
id: l-caf42c8b
scope: repo
status: active
src: agent
---

## Decided
- A quiz has two independent axes: lifecycle (draft → published, decides whether it can be assigned) and sharing (PRIVATE / PENDING / SHARED / REJECTED, decides who sees it). A teacher publishes their own private quiz to assign it, and only "Đề xuất lên hệ thống" moves it to PENDING; a curator (lms.quiz.publish, content.manage, content.lifecycle.approve or *) approves to SHARED or returns it with a reason.
- Quiz name and time limit belong to the quiz. Giao bài no longer asks for them; the BE fills the assignment title and maxDurationMinutes from the active quiz version (runtimeQuiz.info.title, settings.timeLimit "MM:SS" when enableTimeLimit).
- Teachers reuse the admin question-bank workspace (mode="teacher", read-only questions) at /teacher/homework/question-bank and /teacher/homework/quiz-bank.

## Tried and ruled out
- Teacher "Tạo bài mới / Sửa / Nhân bản" in Kho luyện tập only wrote to localStorage (erg:teacher-created-exercises:v1); nothing reached the server. Removed rather than wired up.
- Filtering by viewer inside the GraphQL controller: an arch test allows that controller only the query facade + access support. The filter lives in LcmsQueryOperations.questionBankWorkspaceFor, after the per-tenant cache.

## Watch out
- MUI Stack `spacing` resets child margins to 0, so `mx: "auto"` does not center a child of a Stack; use `alignSelf: "center"`.
- Migration V137 adds lms_quizzes.sharing with default SHARED, so existing quizzes stay visible. Deploy BE before FE.

In the code: BE lcms/quiz/sharing/QuizSharingService, LcmsQuizAuthoringController (/sharing/propose, /sharing/review), lms/internal/core/QuizRunDefaults; FE src/features/lcms/teacher-question-bank-page.tsx, question-bank/components/use-quiz-sharing-actions.tsx.
