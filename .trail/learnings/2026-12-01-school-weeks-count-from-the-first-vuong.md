---
title: "School weeks count from the first day of the school year, and a timetable period entered after its day is never owed"
author: Vuong
date: 2026-12-01
branch: fix/school-week-multi-lesson
id: l-a6c74fb0
scope: repo
status: active
src: agent
touches:
  - src/features/class-log/domain/class-log-model.ts
  - src/features/class-log/hooks/use-class-log-queries.ts
  - src/features/teaching-calendar/domain/schedule-copy.ts
---

## Decided
- "Tuần N" in the class log, the class book and the timetable titles is the school week: week 1 is the Monday-Sunday week that holds the first day of the school's academic year, however late the school starts entering data. With no academic year entered it falls back to 1 September. The backend computes it; the frontend only prints it.
- A period whose timetable event was created after its teaching day ended is "back-filled": it is not missing in the weekly report, the reminders or the teaching-hours list, and confirming it later is not late. Teachers can still fill it in.
- One period can hold several curriculum lessons. The first lesson stays in the old field and the others go in a new list, so old rows, cached weeks and queued offline saves keep working. Omitting the list keeps what is saved; an empty list clears it.
- The owner asked for the outcome (old weeks must not count as owed) but had not confirmed the back-fill rule itself when this shipped (01/12/2026).

## Tried and ruled out
- A per-school "log start date" setting: needs a new column, a screen and someone to fill it in; the creation time of the event gives the same result with no setup.
- The ISO week of the calendar year (what the class log showed before): the week of 5 September read "Tuần 36".
- A join table of lessons per entry: a new entity and repository for what one extra column holds.
- Subtracting holidays from the week number, and a PPCT starting offset for a timetable that begins mid-year: left out, owner has not decided.

## Watch out
- A substitute lesson added to the timetable the next day is also back-filled, so its teacher is never reminded.
- Backend tests run on a fixed clock in November 2026; an event inserted without an earlier creation time counts as back-filled and "missing" assertions fail.
- Deploy the backend before the frontend: the class-log queries select the new fields and fail against an older schema.
- The monthly teaching-hours sheet still numbers weeks 1-5 inside the month; that is a different count on purpose.

In the code:
- Backend (erg-spring, PR 69): LessonLogReader.weekNo / yearStart, LessonScheduleReadPort.backfilledEventIds, column lms_lesson_log_entries.extra_periods (V204), query lms.schoolWeekNo, fixture TeachingScheduleFixtures.event sets created_at = start - 30 days.
- Frontend (PR 76): src/features/class-log/domain/class-log-model.ts (lessonsOf, splitLessons, owed), useSchoolWeekNo in src/features/class-log/hooks/use-class-log-queries.ts, withWeekNo in src/features/teaching-calendar/domain/schedule-copy.ts.
