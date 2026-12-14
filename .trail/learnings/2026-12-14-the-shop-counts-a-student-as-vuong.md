---
title: "The shop counts a student as having no PET once the PET query has finished without a usable PET, whether PET is off or admin paused it"
author: Vuong
date: 2026-12-14
branch: feat/pet-shop-paused
id: l-ee07328f
scope: repo
status: active
src: agent
touches:
  - src/features/elearning/student-pet/use-my-pet-shop.ts
---

## Decided
The student shop (menu item, dock tab, page) follows one hook. "No PET" means the my-pet query has finished (success or error) and there is no PET, or the PET has `paused` set. If the shop page is open at that point (e.g. a `?tab=shop` link), the page goes back to the overview instead of rendering empty.

## Watch out
loadMyPet never returns null. When PET is turned off, the query fails, so `data` stays undefined. Use `isFetched` to tell "still loading" apart from "no PET". Checking `data === null` never fires.

In the code: src/features/elearning/student-pet/use-my-pet-shop.ts (useMyPetShop(accountId, shopOpen, onGone)); the runtime passes `() => setActivePage("overview")`.
