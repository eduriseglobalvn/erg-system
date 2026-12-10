---
title: "Assignment names come from the quiz topic, and re-assigning numbers it Topic (2), (3) without renaming earlier ones"
author: Vuong
date: 2026-12-10
branch: feat/assign-title-from-topic
id: l-e84b8963
scope: repo
status: active
src: agent
touches:
  - contracts/backend/erg-openapi.json
  - contracts/backend/erg-openapi.lock.json
  - src/features/lms/api/lms-assignment-command-api.ts
  - src/features/lms/api/lms-assignment-command-query.ts
  - src/features/lms/components/assign-homework-controller/use-assign-homework-submit.test.ts
  - src/features/lms/components/assign-homework-controller/use-assign-homework-submit.ts
  - src/features/lms/components/assign-homework-desktop-view/setup-card.tsx
  - src/features/lms/components/assign-homework-flow.test.tsx
  - src/features/lms/components/assign-homework-mobile.test.tsx
  - src/features/lms/components/assign-homework-mobile/resource-section.tsx
---

## Decided
Owner rule 10/12/2026 replaces the "<title> 1 / <title> 2" naming bullet in l-4dfca939 (the training/testing rules there still hold).
- The teacher no longer types a title. The server names the assignment after the topic of the first quiz (curriculum topic name), falling back to the quiz title.
- "Số lần giao" (copies, 1..20, default 1) creates N separate assignments: N=1 gives the plain topic name, N>1 gives "Topic (1)".."Topic (N)".
- Re-assigning the same topic to the same target (same class, or the same student set) continues the numbering: the next one is "(2)", "(3)". The earlier assignment is never renamed.
- The reassign preview notice is shown only when copies = 1.

## Watch out
Quick-assign also omits the title now, so its name comes from the topic too. A title sent through the API still wins over the topic name.
In the code: use-assign-homework-controller.ts (copies, displayTitle), use-assign-homework-submit.ts (idempotency key includes "xN" when copies > 1), assignment-kind.ts (clampCopies, MAX_ASSIGN_COPIES, reassignNotice), setup-card.tsx and assign-homework-mobile/resource-section.tsx ("Số lần giao" field).
