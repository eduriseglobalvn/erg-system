---
title: Table questions with one right column per statement use the new scored Nhận định type; Thang đánh giá stays an unscored survey
author: Vuong
date: 2026-12-01
branch: feat/judgement-question-type
id: l-5dfc1369
scope: repo
status: active
src: agent
---

## Decided
IC3 papers often have table questions: each row is a statement and the columns are labels such as Có/Không or Đúng/Sai. We added a separate question kind, "Nhận định" (judgement_matrix). The author marks one correct column per row, and the server scores it automatically with partial credit per row. "Thang đánh giá" (likert_scale) stays as it was, an unscored survey.

## Tried and ruled out
- Making Thang đánh giá scored: on the server it is the survey policy with no answer key, so it is always worth 0. Changing it would also change existing surveys.
- Đúng/Sai: it holds only one statement per question.
- Điểm nóng drawn over a picture of the table: this needs an image upload (broken on staging because of R2 CORS) and a hand-drawn area for every cell.
- Until this kind is deployed, these questions are entered as Phân loại instead: each column becomes a group and each row an item.

## Watch out
- The kind must be registered in many places. On the frontend: domain/quiz scoring, readiness, the type popover, answer-area, quiz-editor-state, the renderer, the player, the bank/elearning/preview mappers, and the demo page.
- On the backend: QuestionKindStrategy, QuestionKindRegistry, a migration, and the GameRoomService filter, because games exclude this kind.
- The frontend and backend PRs must be merged together.

In the code: erg-system question-authoring/judgement-authoring.tsx, components/quiz/questions/judgement-question.tsx; erg-spring-boot QuestionKindStrategy JUDGEMENT, V205__judgement_matrix_question_type.sql. Payload judgementColumns/judgementRows; answer {"judgementResponses":{rowId:columnId}}.
