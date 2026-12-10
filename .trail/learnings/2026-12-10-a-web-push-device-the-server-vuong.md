---
title: "A Web Push device the server dropped as gone must get a fresh subscription, not re-register the same endpoint"
author: Vuong
date: 2026-12-10
branch: fix/push-settings-mobile
id: l-45a2d5e8
scope: repo
status: active
src: agent
touches:
  - src/features/lms/components/lms-account-page.tsx
  - src/features/lms/mobile/hooks/use-pwa-notifications.test.tsx
  - src/features/lms/mobile/hooks/use-pwa-notifications.ts
  - src/features/notifications/components/teacher-notification-settings.tsx
---

## Decided
When the backend gets 404/410 from the push service it disables the device row. On the next app open the heartbeat answers 404, and the client used to register the browser's current subscription again. The browser can keep returning that dead endpoint, so the backend revived the row, the next push hit 410 again, and the loop ran silently: the phone just stopped getting notifications. Now a 404 heartbeat on the Web Push channel unsubscribes and subscribes fresh before registering.

## Watch out
Only a 404 (ApiClientError) triggers the resubscribe; network errors still re-register as before, so a flaky connection does not churn subscriptions. A 404 also happens when another account signed in on the same browser took the device; a fresh subscription is harmless there.

In the code: syncRegistrationWithApi in src/features/lms/mobile/hooks/use-pwa-notifications.ts; backend side is WebPushNotificationDeliveryAdapter.classify -> NotificationDeviceMaintenanceService.expireDevice (erg-spring).
