---
title: Student lists sort by Vietnamese given name on the client; paged lists need a backend sort key
author: Vuong
date: 2026-12-09
branch: fix/student-lists-sort-by-given-name
id: l-06f75ed2
scope: repo
status: active
src: agent
touches:
  - src/features/class-log/attendance/attendance-export.ts
  - src/features/class-log/attendance/attendance-model.test.ts
  - src/features/class-log/attendance/attendance-model.ts
  - src/features/class-log/attendance/attendance-query.ts
  - src/features/class-log/attendance/components/student-attendance-list.tsx
  - src/features/elearning/class-leaderboard/class-rank-model.ts
  - src/features/elearning/portable-exam/api/portable-exam-identity.ts
  - src/features/lms/api/lms-class-score-board-api.ts
  - src/features/lms/api/lms-classroom-api.ts
  - src/features/lms/classroom/components/class-management-page.tsx
---

## Decided
Student lists are ordered A to Z by the Vietnamese given name (the last word), with ties broken by family + middle name, using one shared comparator. The sort is applied once where the data is loaded or mapped (class workspace mapper, score board loader, attendance roster, homework progress rows), so every screen that reads that data gets the same order. Ranking and score views keep their own order and use the name only as a tie-break.

## Watch out
The backend orders students by full_name, which in Vietnamese sorts by family name. Lists that the server pages (school student directory, 20 per page; class workspace roster, page 0 size 50) can only be fixed with a backend given-name sort key. A client-side sort on one page reorders only that page.

In the code: src/domain/school/student-name-order.ts (compareStudentNames, sortByStudentName, splitStudentName).
