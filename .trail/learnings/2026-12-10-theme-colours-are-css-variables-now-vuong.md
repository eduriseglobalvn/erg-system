---
title: "Theme colours are CSS variables now, so colour maths and stored colours need plain values"
author: Vuong
date: 2026-12-10
branch: feat/student-theme
id: l-e223d235
scope: repo
status: active
src: agent
touches:
  - src/components/dashboard/dashboard-metric-card.tsx
  - src/components/portal/portal-sidebar-styles.ts
  - src/components/quiz/player-template-surface.test.ts
  - src/components/quiz/player-template-surface.ts
  - src/components/quiz/question-navigator.mui.test.tsx
  - src/components/quiz/question-navigator.tsx
  - src/components/quiz/review/review-summary-header.test.tsx
  - src/components/quiz/time-up-overlay.tsx
  - src/features/elearning/class-leaderboard/components/leaderboard-podium.tsx
  - src/features/elearning/student-dashboard/components/student-dashboard-content-views.tsx
---

## Decided
Students will pick one of 8 colour schemes (owner approved 10/12/2026; light stays the default and the only one staff see). To make the whole portal follow the choice without rewriting ~400 files, the shared colour tokens became CSS variables with the light value as fallback, and MUI gets a separate theme object per scheme, swapped by the provider. Nothing changes for anyone until a scheme is set.

## Tried and ruled out
- MUI `cssVariables` + `colorSchemes`: only covers MUI's own palette, and its built-in schemes are light/dark, not 8 named ones. App code doing `alpha(theme.palette…)` would still compute with the light value.
- Reading every colour from `useTheme()`: means touching every token usage.
- `color-mix()` for translucent colours: Safari 16.2+, the floor is iPhone 7 on Safari 15. Channel variables with `rgb(R G B / a)` work there.

## Watch out
- MUI `alpha()`, `getContrastRatio()` etc. throw on a themed token because it is `var(...)`. Use `ergAlpha` (takes tokens and plain colours).
- CSS variables do not resolve in SVG presentation attributes (`stroke=`, `fill=`), chart props, `<input type="color">`, or anything saved to the server. Use the plain light values there. Quiz theme presets are stored data, so they stay plain; a teacher-picked quiz look is a fixed design and does not follow the student's scheme.
- In tests, jsdom cannot resolve `var()`: computed colours come back as the token string with the fallback hex lower-cased, and `var()` border colours come back as black. Compare to the token (lower-cased) or read the emitted CSS text instead.
- Still not themed: hand-written hex in ~100 files (quiz player, sidebar, rank, PET) and the static token groups (podium, tier tints). The picker stays hidden in production until those are done, and the choice is only saved on the device until the backend stores it per account.

In the code: src/themes/erg-color-schemes.ts (schemes, `ergAlpha`, `ergLightColor`, `ergLightTint`, `ergSchemeCssVars`), src/themes/erg-enterprise-tokens.ts, src/themes/erg-enterprise-theme.tsx (`createErgTheme`), src/themes/ErgMuiProvider.tsx, src/themes/student-theme-store.ts (localStorage key `erg.student-theme.<accountId>`, QA flag `erg.student-theme.preview` = "1"), src/components/quiz/player-template-surface.ts, src/features/lcms/quiz/quiz-theme/quiz-theme-presets.ts.
