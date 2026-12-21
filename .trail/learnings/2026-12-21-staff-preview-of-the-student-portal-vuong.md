---
title: "Staff preview of the student portal is allowed by the preview permission, not by a student workspace"
author: Vuong
date: 2026-12-21
branch: fix/teacher-student-preview
id: l-5a43a15d
scope: repo
status: active
src: agent
touches:
  - src/app/router/route-guards.ts
---

## Decided
Teachers and PĐT never get the STUDENT workspace (backend gives them no student.workspace.access, on purpose, so they never look like students). The /student guard therefore checks the preview permission against the person's own TEACHER/ADMIN workspace.

## Tried and ruled out
- Giving teachers student.workspace.access in the backend role catalog: makes staff look like students (landing, workspace switcher, student-only checks).
- Adding STUDENT to the projected workspaces for preview staff: same side effects on the switcher and landing.

## Watch out
Admin accounts with "*" hold every workspace, so a preview bug that only staff without admin see will not reproduce on an admin login.

In the code: src/app/router/route-guards.ts previewStaffWorkspace inside enforceWorkspaceRoute; permission elearning.student.preview (STUDENT_PREVIEW_PERMISSION).
