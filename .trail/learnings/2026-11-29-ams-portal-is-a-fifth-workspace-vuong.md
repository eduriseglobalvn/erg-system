---
title: AMS portal is a fifth workspace that runs on dev fixtures until its backend exists
author: Vuong
date: 2026-11-29
branch: feat/ams-portal
cost: { minutes: 30, tokens: 185344 }
id: l-d41d3ac2
scope: repo
status: active
src: agent
touches:
  - src/features/ams/api/ams-types.ts
  - src/features/ams/schools/handover-wizard.tsx
  - src/features/ams/dashboard/dashboard-view.tsx
  - src/features/ams/dashboard/dashboard.test.tsx
  - src/features/ams/finance/depreciation-view.tsx
  - src/features/ams/finance/finance.test.tsx
  - src/features/ams/pages/ams-dashboard-page.tsx
  - src/features/ams/pages/depreciation-page.tsx
  - src/features/ams/pages/roles-page.tsx
  - src/features/ams/pages/sheets-page.tsx
---

## Decided
- AMS (IT-asset portal, host ams.erg.edu.vn) is added as workspace "AMS" next to ADMIN/TEACHER/STUDENT/CRM, path prefix /ams on the LMS host and in dev; it uses the "lms" session portal, not a new one.
- The erg-spring backend module does not exist yet, so the UI reads runtime fixtures (dev only, VITE_ENABLE_RUNTIME_FIXTURES=true) and the guessed REST paths are allow-listed as outside the contract.
- Location of an asset (school/room/seat) changes only through movement vouchers, never via bulk edit; schools come from LMS and are never created in AMS; money is hidden unless the ams.finance permission is held.

## Watch out
- Real sessions get access-denied on /ams until the backend puts "AMS" in the workspaces claim and grants ams.read / ams.manage / ams.finance / ams.admin.
- When the backend lands, replace the allow-list entries with real contract paths and check field names against the guessed types.

In the code: src/features/ams/ (api/ams-types.ts, ams-api.ts, hooks/use-ams-access.ts), src/routes/portals/ams-routes.tsx, src/test/fixtures/ams-fixtures.ts, scripts/check-api-endpoints-in-contract.mjs (ALLOWED_OUTSIDE_CONTRACT, reason "AMS backend module chưa có, làm sau UI"), route-permission-matrix.ts rows for /ams.
