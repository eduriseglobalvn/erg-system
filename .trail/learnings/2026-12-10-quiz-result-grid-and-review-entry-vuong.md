---
title: "After hand-in the side grid must open review, and graded questions are painted by result"
author: Vuong
date: 2026-12-10
branch: fix/quiz-result-review
id: l-qrr-1210
scope: repo
status: active
src: agent
touches:
  - src/features/lcms/quiz/player/player-ready-view.tsx
  - src/features/lcms/quiz/player/use-player-ready-handlers.ts
  - src/components/quiz/review/review-layout.tsx
  - src/components/quiz/player-shell-runtime/player-shell-runtime-helpers.ts
---

## Decided
- "Bấm câu không xem được": the question grid next to FinalResultScreen used handleJumpToQuestion, which only moves currentIndex behind the result screen. After hand-in it now calls handleReviewQuestion. On phone, ReviewLayout always opened on the grid; a question tapped on the result screen now opens its detail (`detailFirst`).
- "Câu sai vẫn xanh": the taking grid only knew done/current/todo, and `done` is the quiz accent colour (often green). Questions with a graded record (checked practice question, finished attempt) now use the review states via gradedCellStates; a test shows no right/wrong before hand-in.
