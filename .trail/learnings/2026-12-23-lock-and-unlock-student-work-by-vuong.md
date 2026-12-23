---
title: "Lock and unlock student work by the server's clock, not the device's"
author: Vuong
date: 2026-12-23
branch: fix/assignment-open-server-clock
id: l-4814c755
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-dashboard/components/student-assignment-todo.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-assignments-view.test.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-assignments-view.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-content-views.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-mobile-overview.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-view-primitives.tsx
  - src/features/elearning/student-dashboard/utils/assignment-board.ts
  - src/features/lms/components/homework-panel.tsx
  - src/lib/api-client.ts
---

## Decided
Student devices run minutes off, so a test set for 14:40 stayed locked after it had opened. The page now follows the server's time and re-checks every 5 seconds, so a student already waiting sees the work open without a reload. The server still has the last word when an attempt starts.

In the code: `useServerNow()` / `serverNow()` in `src/lib/server-clock.ts`, fed by the `Date` header of POST answers.

## Tried and ruled out
Reading the `Date` header of any answer: a GET on production came back hours old from a cache, so only POST answers count.

## Watch out
Do not compare an opening time with `Date.now()`, nor take the time once with `useState(() => Date.now())`: the page then stays locked until reloaded.
