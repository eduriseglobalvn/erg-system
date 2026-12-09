---
title: "Tự ôn: mỗi câu đúng cho XP theo rank, có trần XP mỗi ngày giờ VN"
author: Vuong
date: 2026-12-09
branch: feat/bug-016-self-practice
id: l-66aede1e
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/domain/quiz/quiz-runtime-types.ts
  - src/features/elearning/student-dashboard/components/student-dashboard-content-views.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-quiz-session.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-top-menu.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime.tsx
  - src/features/elearning/student-dashboard/components/student-sidebar.tsx
  - src/features/elearning/student-dashboard/types/dashboard-view-types.ts
  - src/features/elearning/student-dashboard/utils/student-nav-icons.ts
---

## Decided
Owner decision 09/12/2026 (BUG-016): students can self-practice any existing quiz without an assignment. Each correct answer gives XP scaled by current rank, because a flat 1 XP was too little to climb at high ranks:
Gỗ 1, Sắt 2, Đồng 2, Bạc 3, Vàng 4, Bạch kim 5, Kim cương 6, Cao thủ/Thách đấu 6.
Daily cap per Vietnam day: 50/75/100/150/200/250/300/300 in the same order (about half a rank step).
No done/not-done split in the list: practice is continuous ("ôn xuyên suốt").

## Watch out
The player runtime falls back to assignmentId = quizId when there is no assignment; the start call must strip it or the server treats it as an assignment attempt.

In the code: player-shell-session.ts ensureServerAttempt; student-dashboard-practice-view.tsx; BE erg-spring-boot PR #119 (reason PRACTICE).
