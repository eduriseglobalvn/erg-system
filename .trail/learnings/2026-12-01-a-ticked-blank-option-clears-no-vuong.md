---
title: "A ticked blank option clears 'no correct answer' at once, and an untouched new question is dropped on leaving it"
author: Vuong
date: 2026-12-01
branch: fix/quiz-editor-staging-bugs-2
id: l-eca958e0
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/choice-authoring.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/choice-authoring.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/choice-row.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/classify-authoring.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/classify-authoring.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/classify-column.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/convert-slide-type.test.ts
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/matching-authoring.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/question-editor-shell.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/question-authoring/question-readiness.test.ts
---

## Decided
- Readiness counts a tick on a still-blank option as a chosen correct answer, so the "Chưa chọn phương án đúng" chip clears on the click (staging bug E6). The blank option itself still blocks publishing (blank-option), so nothing unready slips through. This reverses an earlier test that wanted no-correct to stay until the option had text.
- "Thêm câu" in the question editor followed by leaving the new question untouched (selecting another question, closing the editor, or adding again) removes it, so no blank "(Chưa có đề bài)" question with a red dot stays behind. Untouched = the slide JSON, ignoring `status`, equals what it was right after insertion. Any edit keeps it. Only the editor's button is covered; the list's "Thêm câu hỏi" is not.

## Tried and ruled out
- Comparing slide object identity: every autosave rewrites status unsaved→draft (markUnsavedSlidesAsDraft), giving a new object, so identity says "edited" for a blank question.

## Watch out
- removeSlides now keeps the current selection when the selected slide is not among the removed ones; before it always jumped to the first node. The cleanup relies on this so moving to another question keeps that question selected.
- "Thêm câu" feeling slow / showing "Đang lưu…" (C4) is the send-on-question-change flush (spec §9.2) sending the whole draft, not the add itself.

In the code: hooks/use-discard-untouched-question.ts, hooks/use-quiz-editor-state.ts removeSlides, components/question-authoring/question-readiness.ts (single_choice/multiple_response case).
