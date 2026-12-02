---
title: "AMS gets its own host through the Cloudflare dashboard, and its three roles split on delete and logs"
author: Vuong
date: 2026-11-30
branch: feat/ams-portal
cost: { minutes: 6, tokens: 142531 }
id: l-c71956cb
scope: repo
status: active
src: agent
touches:
  - src/features/ams/mobile/label-pair.test.ts
  - src/features/ams/mobile/label-pair.ts
  - src/features/ams/mobile/mobile-audit-rooms-view.tsx
  - src/features/ams/mobile/mobile-audit-scan-view.tsx
  - src/features/ams/mobile/mobile-b.test.tsx
  - src/features/ams/mobile/mobile-install-view.tsx
  - src/features/ams/mobile/mobile-label-pair-view.tsx
  - src/features/ams/mobile/mobile-move-view.tsx
  - src/features/ams/mobile/mobile-onboard-room-view.tsx
  - src/features/ams/mobile/mobile-progress.tsx
---

## Decided
- ams.erg.edu.vn is served by the same FE container as lms (own origin so the AMS PWA installs as a separate app). The host is added as a Public Hostname on the Cloudflare tunnel dashboard: ams.erg.edu.vn -> http://localhost:8081 (prod FE), ams-stg.erg.edu.vn -> http://localhost:8181 (staging FE). No CORS change: the FE nginx proxies /api to the backend on the same origin. Users log in once more on the new host because the session is stored per origin.
- Owner's role rule (01/12/2026): Admin = all ams.* including activity log and admin rules; Manager = read, manage, delete, finance but no log/admin; IT staff = read + manage, never delete. Permissions: ams.read, ams.manage, ams.delete, ams.finance, ams.admin.
- Photos go to the private R2 bucket under ams/<tenant>/<yyyy>/<MM>/; documents (minutes, contracts) go to a Google Drive Shared Drive. QR only, no serial barcode reader. Depreciation is straight-line from the month after first handover; the owner may change it later.

## Tried and ruled out
- Editing a cloudflared config file on the server: there is none. The tunnel runs with --token-file, so its ingress lives in the Cloudflare dashboard only.

## Watch out
- PDT gets every non-CRM permission automatically in the role catalog; ams.* must be excluded there or PDT staff become AMS admins.

In the code: tunnel ingress can be read on the server with `curl -s 127.0.0.1:20241/config` (hostnames only). FE nginx template deploy/nginx/default.conf.template; host mapping src/platform/workspaces/workspace-domain.ts.
