---
title: "PET clothes scale around the frame's feet; the shop is a student menu tab, not a dialog"
author: Vuong
date: 2026-12-14
branch: feat/student-game-shop
id: l-f3a3b33e
scope: repo
status: active
replaces: l-68792027
src: agent
touches:
  - src/features/elearning/student-dashboard/components/student-dashboard-bottom-dock.test.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-bottom-dock.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-top-menu.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-workspace-runtime.tsx
  - src/features/elearning/student-dashboard/components/student-sidebar.tsx
  - src/features/elearning/student-dashboard/types/dashboard-view-types.ts
  - src/features/elearning/student-dashboard/utils/student-nav-icons.ts
  - src/features/elearning/student-pet/components/pet-gate.tsx
  - src/features/elearning/student-pet/pet-model.test.ts
---

## Decided
- A worn item is the same square frame as the PET (same stage and motion) drawn on top. It was rendered on the common owl; other species need it scaled by the pipeline's wear-scale table, around the ground point of the frame (50% across, 88% down).
- 14/12/2026 the owner asked for the shop to leave the PET dialog and become its own menu entry styled like a game shop. It is now a tab of the student dashboard (`?tab=shop`, page key "shop"): sidebar group "PET" with the xu badge, and a "Cửa hàng" dock item after Bài tập on mobile. Being a tab, it needs no route or permission row. The PET panel's "Cửa hàng" button switches to that tab.
- The menu shows only while the PET query returns a PET. It should also hide when the admin pauses PET (`paused`, PR #219); the code marks that with a shortcut comment.
- Owned clothes have their own "Tủ đồ của tôi" shelf now. Trứng, Bộ sưu tập PET, Bộ sưu tập đồ and Wayground are locked "Sắp có" tiles with no API yet.
- Item rarity is derived from the price only (gems → Huyền thoại, ≥180 xu Sử thi, ≥120 Hiếm, else Thường); there is no rarity field in the BE.

## Tried and ruled out
- Scaling around the frame's centre (what the render notes said): on composites of cửu vĩ, rồng lửa, bạch hổ, kỳ lân at stage 6 the glasses sat on the forehead and the scarf across the face. Around the feet they land on the eyes and neck.

## Watch out
- student-dashboard-workspace-runtime.tsx has a 400-line cap enforced by a policy test; the PET/wallet queries live in a hook to stay under it.
- Clothes were checked on still composites only; each worn layer is its own animated WebP and may start a few frames off the PET.

In the code: PetFigure (WEAR_ORIGIN), pet-model.ts (SHOP_ITEMS, WEAR_SCALE, itemRarity), components/pet-shop-page.tsx and its hero/shelves/dialogs, use-my-pet-shop.ts, public/pets/wear.
