---
title: ERG Hack keeps the answer-then-box loop and is only redrawn; a frame must not style all its children
author: Vuong
date: 2026-12-25
branch: feat/hacklab-ui
id: l-183673fb
scope: repo
status: active
src: agent
touches:
  - src/features/games/hack/ui/hack-ui.tsx
  - src/features/games/hack/screens/play-screen.tsx
---

## Decided
- The owner (Vương, 26/12/2026) asked for the gameplay of the answer-then-pick-a-box hacking quiz as it is, with an interface of our own drawn from his HackLab class plan and our PETs. The server already ran that loop, so the student screens were redrawn and the rules barely changed.
- Other players' PETs come from a hash of their player id: the room tells nobody's PET. The student sees their real PET. Sending real PETs needs a backend field.
- Break-in dialog: pick a classmate, pick one of five passwords, then confirm with the red button. There is no cancel because the server has none.
- The red "vault touched" strip sits over the top bar, not over the stage, so it never covers the question card.

## Tried and ruled out
- A typed terminal, a typing shooter and a tower of logic locks were all rejected by the owner before this.
- A frame rule `& > *` that set `position: relative` on every child: in a real room it won over the backdrop's own `position: absolute` (style injection order differs from the dev preview) and pushed the whole screen down.

## Watch out
- Playwright cannot click the bobbing secret boxes ("not stable"); scripts press the keys 1 to 3.
- Check a redrawn screen in a real trial room, not only in the dev preview.

In the code: src/features/games/hack/ui/hack-ui.tsx (HackScreen, petFor), src/features/games/hack/screens/play-screen.tsx.
