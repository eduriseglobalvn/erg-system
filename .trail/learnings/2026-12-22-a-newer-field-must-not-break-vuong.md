---
title: "A newer field must not break pages while the backend is still old, so GraphQL requests can drop it and retry"
author: Vuong
date: 2026-12-22
branch: fix/bugs-1222
id: l-db74f6a8
scope: repo
status: active
src: agent
touches:
  - src/lib/graphql-client.ts
  - src/features/elearning/support-tickets/components/support-ticket-create-dialog.tsx
---

## Decided
- When the frontend starts reading a field the deployed backend may not have yet, list it in `optionalFields` of `graphQlRequest` (`src/lib/graphql-client.ts`). The frontend and backend deploy separately, and a single unknown field otherwise fails the whole document, taking the page down.
- Two classes of one school can share a name only across school years (unique index on school, name, academic year), so class pickers tell them apart by grade and school year. Grade alone never does.

## Watch out
- The fallback matches graphql-java's "Field 'x' in type" validation message and strips the word from the whole document, so the name must not also be used for something else in that document.

In the code: `src/lib/graphql-client.ts`, `src/features/elearning/support-tickets/components/support-ticket-create-dialog.tsx`
