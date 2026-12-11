---
title: "Attendance totals by term split the school year at 16 January on the frontend, because the backend has no terms"
author: Vuong
date: 2026-12-11
branch: feat/attendance-range-summary
id: l-7046861d
scope: repo
status: active
src: agent
touches:
  - contracts/backend/schema.graphqls
  - contracts/backend/schema.graphqls.lock.json
  - src/features/class-log/api/class-log-api.ts
  - src/features/class-log/api/class-log-query-keys.ts
  - src/features/class-log/api/class-log.graphql
  - src/features/class-log/attendance/attendance-export.ts
  - src/features/class-log/attendance/attendance-sheet-model.test.ts
  - src/features/class-log/attendance/attendance-sheet-model.ts
  - src/features/class-log/attendance/components/attendance-sheet.tsx
  - src/features/class-log/attendance/components/period-attendance-page.tsx
---

## Decided
The teacher's Bảng tổng (attendance) offers Tháng, Học kỳ I, Học kỳ II and Cả năm học. The backend returns the whole school year in one request (bounds from the school's academic-year record, else 1 Sep to 31 Aug). The frontend cuts it: HK1 runs from the year start to 15/01, HK2 from 16/01 to the year end. This is the same 16/01 convention the score sheet already uses.

## Tried and ruled out
- Fetching one class week per request for a term or the year: that is about 40 requests. The month view still does it per week.
- A term table or term config in the backend: none exists, and adding one was out of scope.

## Watch out
- If a school ever stores real term dates, change both the score sheet's term start and the attendance split together.
- The year query is keyed on the chosen date, so changing the date refetches the year.

In the code: BE `lessonLogClassYear(classId, date, subjectId)` (LessonLogQueryUseCase.classYear, LessonLogReader.yearRange). FE `rangeOfYear` and `attendanceTotals` in attendance-sheet-model.ts; termStart in class-score-sheet-model.ts.
