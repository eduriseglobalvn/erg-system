---
title: "Student quiz Back button uses a pushed guard history entry, and integrity counters ride on the submit as one client event"
author: Vuong
date: 2026-12-09
branch: fix/quiz-back-and-anticheat
id: l-e60ced6b
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-dashboard/api/student-dashboard-api.ts
  - src/features/elearning/student-dashboard/components/student-dashboard-practice-view.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-quiz-session.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime.tsx
  - src/features/elearning/student-dashboard/types/student-dashboard-types.ts
  - src/features/lcms/quiz/player/player-ready-view.tsx
  - src/features/lcms/quiz/player/player-shell-props.ts
  - src/features/lcms/quiz/player/player-shell-runtime.tsx
  - src/features/lcms/quiz/player/player-shell-runtime/use-player-actions.ts
  - src/features/lcms/quiz/player/use-player-runtime.ts
---

## Decided
- The quiz is React view state on the student home, not a URL, so Back used to leave the portal. The session pushes one extra history entry (same URL) and listens for popstate: while taking it asks "Thoát bài làm?", otherwise it returns to the student home.
- The guard entry copies TanStack Router's state and sets `__TSR_index` to +1 with a fresh key, because TanStack computes back/forward steps from that index.
- Integrity counters (focus lost, paste blocked, untrusted clicks, fast answers, uniform clicks) are sent as one `clientEvents` item `{type: "integrity_summary", result: {...}}` on the existing submit. The backend already stores client events per attempt in Mongo (AttemptEventRecorder.recordClientBatch); no new backend field.

## Tried and ruled out
- Re-pushing the guard inside the popstate handler: Chrome skips entries pushed without a user gesture, so it is re-pushed when the student taps "Ở lại làm bài".

## Watch out
- No teacher screen or read API shows `integrity_summary` yet; that is backend work.
- Unmount drops an unused guard with history.back() only when no session is mounted (module counter), which keeps StrictMode double-mount safe.

In the code: src/features/lcms/quiz/player/integrity/use-quiz-integrity-guard.ts, quiz-integrity-model.ts, student-dashboard-quiz-session.tsx
