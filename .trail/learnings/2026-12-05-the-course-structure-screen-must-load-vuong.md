---
title: The course structure screen must load every page of lessons because the server never returns more than 50
author: Vuong
date: 2026-12-05
branch: fix/structure-loads-all-lessons
cost: { minutes: 27, tokens: 161865 }
id: l-65b2ae48
scope: repo
status: active
src: agent
touches:
  - src/features/lms/learning-resources/api/learning-resource-authoring-library-query-api.ts
  - src/features/lcms/admin-operations/components/curriculum-teaching-plan/use-teaching-plan-sync.ts
---

## Decided
The course structure screen now loads lessons page by page until the server says there are no more. The lesson row's delete button deletes the lesson through the content item API, after a confirm dialog.

## Tried and ruled out
Asking for a bigger page (the screen asked for 120): the backend caps every page at 50, silently. Raising the backend cap only moves the cliff.

## Watch out
The symptom looks like data loss: add lessons to one module and lessons of another module vanish, because the list is newest-first across all subjects and only the first 50 arrive. The rows are still in the database. Lessons created from the KCT are content items, not taxonomy nodes, so the roadmap's folder actions (edit, delete) did nothing for them; the edit pencil on a lesson row is still not wired.

In the code: loadLearningResourceStudioWorkspaceData in learning-resource-authoring-library-query-api.ts; HARD_MAX_PAGE_SIZE = 50 in LearningResourceLibraryReadService.java (backend); use-roadmap-actions.ts onDeleteFolder, target type "resource".
