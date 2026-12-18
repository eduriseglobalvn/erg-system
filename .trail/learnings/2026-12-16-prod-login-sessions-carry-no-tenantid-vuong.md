---
title: "Prod login sessions carry no tenantId, so hooks must fall back to the default tenant"
author: Vuong
date: 2026-12-16
branch: fix/notification-teacher-classes
id: l-9dc8629d
scope: repo
status: active
src: agent
touches:
  - src/features/games/teacher/use-teacher-classes.ts
  - src/features/notification-campaigns/api/use-audience-directory.ts
---

## Decided
- Any hook that reads the tenant from the auth session must fall back to the default tenant when it is missing. Logins through the BFF on prod store no tenantId, so a `session?.tenantId ?? ""` guard silently disables the query and the UI shows an empty list instead of an error.

## Watch out
- Unit tests usually mock the session with tenantId "erg", which hides this. Add a case with a session that has no tenantId.

In the code:
- Pattern: `session?.tenantId?.trim() || getDefaultTenantId()` (from `@/lib/graphql-client`), as in `src/features/games/teacher/use-teacher-classes.ts` and `src/features/notification-campaigns/api/use-audience-directory.ts`.
- Symptom seen: teacher compose notification, "Chọn lớp" showed "Chưa có lớp nào bạn dạy" while `LmsTeacherHomeworkWorkspace` returned 41 classes.
