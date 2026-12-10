---
title: Question bank topics can be created from the quiz editor; only empty ones can be renamed or deleted there
author: Vuong
date: 2026-12-10
branch: feat/quiz-editor-topic-crud
id: l-40f710cd
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/quiz/quiz-editor/components/quiz-editor-workspace.picker.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/quiz-editor-workspace.tsx
  - src/features/lcms/quiz/quiz-editor/components/quiz-list/topic-name-dialog.tsx
  - src/features/lcms/quiz/quiz-editor/components/quiz-list/topic-rail.test.tsx
  - src/features/lcms/quiz/quiz-editor/components/quiz-list/topic-rail.tsx
  - src/features/lcms/quiz/quiz-editor/hooks/use-topic-commands.ts
---

## Decided
The question bank / quiz editor topic rail can add a topic, and rename or delete one that has no questions yet, so extra question sets (e.g. IC3 GS6 LV3 Part 1/2 EN/VI imported from Excel) get their own topic without touching existing topics or editing in KCT. It reuses the existing curriculum topic REST commands; no new API or DB column.

## Tried and ruled out
A separate "bank-only" topic kind (code prefix or new table): the rail reads CurriculumTopic rows from questionBankWorkspace, which has no code field, and a new kind would need a schema change.

## Watch out
- These are real KCT topics: they show in KCT as draft, and KCT "overwrite teaching plan" deletes all topics of the level (fails on a topic that has questions).
- Rename also re-slugs the code; a clash in the level is a 409 toast.
- Topics that already have questions are renamed in KCT, not here (the rail hides the menu).

In the code: src/features/lcms/quiz/quiz-editor/hooks/use-topic-commands.ts, components/quiz-list/topic-rail.tsx
