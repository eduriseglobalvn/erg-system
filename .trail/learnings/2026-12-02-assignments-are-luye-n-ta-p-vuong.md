---
title: "Assignments are Luyện tập or Kiểm tra: training counts the highest handed-in attempt, testing allows one attempt"
author: Vuong
date: 2026-12-02
branch: feat/assignment-kind
id: l-4dfca939
scope: repo
status: active
replaces: l-c2d87be8
src: agent
touches:
  - contracts/backend/erg-openapi.json
  - contracts/backend/erg-openapi.lock.json
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/features/elearning/student-dashboard/api/student-dashboard-api.ts
  - src/features/elearning/student-dashboard/api/student-dashboard.graphql
  - src/features/elearning/student-dashboard/components/student-assignment-parts.tsx
  - src/features/elearning/student-dashboard/components/student-assignment-submitted.tsx
  - src/features/elearning/student-dashboard/components/student-assignment-todo.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-assignments-view.test.tsx
---

## Decided
Owner rule 02/12/2026 replaces "score = latest handed-in". The teacher picks the kind when assigning; there is no attempt-limit input any more.
- Luyện tập (training): unlimited redo, every handed-in attempt is kept; the gradebook and the student page count the highest and also show the latest. Clicking a training cell in the teacher sheet opens the attempt log.
- Kiểm tra (testing): exactly one attempt; a dropped connection resumes the same in-progress attempt; no redo after hand-in. The sheet shows one score.
- Re-assigning the same package to the same class is a separate assignment named "<title> 2", "<title> 3" (the untouched first one becomes "<title> 1"), with its own gradebook column.

## Tried and ruled out
The re-assign bug was not on the server: the create idempotency key was a hash of quizIds|startAt|dueAt|title|recipient, so a second quick-assign on the same day with the default due date produced the same key and the server replayed the old assignment. The key now includes a per-form nonce; do not drop it to "dedupe" double clicks across forms.

## Watch out
In the code: src/features/lms/components/assignment-kind.ts (kinds, reassign notice), assign-homework-recipient.ts createAssignFormNonce, lms-class-score-board-api.ts (non-topic columns keyed assignment:<id>, column.testing), student-dashboard utils/assignment-board.ts countedTen. Topic columns still merge every assignment of a topic (owner rule 18/11).
