---
title: "After the first production trial: students may change their own password, deleting a staff account means anonymising it, and Tài nguyên is switched off"
author: Vuong
date: 2026-12-02
branch: feat/trial-feedback
id: l-f4ed932d
scope: repo
status: active
src: agent
touches:
  - src/components/learning-resources/learning-resource-workspace-labels.ts
  - src/features/lms/components/assignment-progress-live.ts
  - scripts/bundle-budget.json
---

## Decided
Owner feedback after the 02/12/2026 trial with real classes:
- Students can change their own password with only the current password and a simple new one. They are still never forced to change it and still get no onboarding. This replaces the earlier "students cannot change passwords" rule.
- A teacher can lift a student's login lock without resetting the password.
- "Delete a staff account for good" keeps the user row and anonymises it at once, top admin only, because about 50 tables point at users and a real row delete would take other people's attempts, schedules and audit with it. Class-teacher and homeroom links are cleared.
- The Tài nguyên pages (admin and teacher) show a coming-soon page until the owner says otherwise; admin login lands on the admin home.
- The teacher's progress screen is live over the shared socket; its headcount is the assigned roster, not the students who handed in.
- The gradebook is one Excel-like grid: every topic of the class on a 100 scale, an optional attendance block, and one remark per student per class shared by all its teachers.

## Tried and ruled out
- A new socket for live progress: the shared one was already in production; a new topic on it was enough.
- A "Năm học & học kỳ" step with semesters: the backend has school years only, no per-school semesters, and the old screen never had them either. The step is called "Năm học".

## Watch out
- Unlocking does not clear the per-IP login limiter (30 failed logins a minute); a whole computer lab behind one address can stay blocked for up to a minute.
- Presence in live progress lives in one backend instance.
- The gradebook's term boundaries are fixed dates (01/09 and 16/01), not the school's own year.
- The student portal is precached for school labs, so anything added to it counts against the precache budget.

In the code:
- RESOURCES_ENABLED in src/components/learning-resources/learning-resource-workspace-labels.ts
- progress:<assignmentId> topic; src/features/lms/components/assignment-progress-live.ts
- DELETE /api/v1/admin/users/{id}/permanent; purge-employee-dialog.tsx
- scripts/bundle-budget.json _precache_byte_budget
